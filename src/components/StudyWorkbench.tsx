import React, {useMemo, useState} from 'react';
import type {User} from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  FileText,
  Info,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {CLINICAL_CASE_PRESETS, STUDY_TYPE_CONFIGS} from '../data/echoParameters';
import {TRANSDUCERS} from '../data/transducers';
import {saveEchoStudy} from '../services/studyService';
import type {
  EchoParameterMap,
  EchoStudyRecord,
  StudyInterpretation,
  UltrasoundStudyType,
} from '../types/echo';
import {StatusLabel, getStatusLabelText} from './StatusIndicator';

interface StudyWorkbenchProps {
  user: User;
  initialTransducer?: string;
  editingStudy?: EchoStudyRecord | null;
  onStudySaved: (studyId: string) => void;
  onClearEditing?: () => void;
}

export const StudyWorkbench: React.FC<StudyWorkbenchProps> = ({
  user,
  initialTransducer,
  editingStudy,
  onStudySaved,
  onClearEditing,
}) => {
  const [studyType, setStudyType] = useState<UltrasoundStudyType>(() => {
    if (editingStudy?.parameters?.tipoEstudio) {
      const found = STUDY_TYPE_CONFIGS.find(
        (c) => c.label === editingStudy.parameters.tipoEstudio || c.id === editingStudy.parameters.tipoEstudio
      );
      if (found) return found.id;
    }
    return 'abdominal';
  });
  const [patientLabel, setPatientLabel] = useState(editingStudy?.patientLabel || '');
  const [indication, setIndication] = useState(editingStudy?.indication || '');
  const [studyDate, setStudyDate] = useState(
    editingStudy?.studyDate || new Date().toISOString().slice(0, 10)
  );
  const [transducer, setTransducer] = useState(
    editingStudy?.transducer || initialTransducer || STUDY_TYPE_CONFIGS[0].recommendedTransducer
  );
  const [windowQuality, setWindowQuality] = useState('Buena');
  const [parameters, setParameters] = useState<EchoParameterMap>(
    editingStudy?.parameters || {}
  );
  const [interpretation, setInterpretation] = useState<StudyInterpretation | null>(
    editingStudy?.interpretation || null
  );

  const [interpreting, setInterpreting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAllGuides, setShowAllGuides] = useState(true);
  const [guideOverrides, setGuideOverrides] = useState<Record<string, boolean>>({});
  const [activeGroup, setActiveGroup] = useState<string>('Todos');

  const activeConfig = useMemo(
    () => STUDY_TYPE_CONFIGS.find((c) => c.id === studyType) || STUDY_TYPE_CONFIGS[0],
    [studyType]
  );

  const filledCount = useMemo(
    () =>
      Object.entries(parameters).filter(
        ([k, val]) => k !== 'tipoEstudio' && val !== '' && val !== undefined && val !== null
      ).length,
    [parameters]
  );

  const fieldGroups = useMemo(() => {
    const groups: string[] = [];
    for (const f of activeConfig.fields) {
      if (f.group && !groups.includes(f.group)) {
        groups.push(f.group);
      }
    }
    return groups;
  }, [activeConfig]);

  const groupedFields = useMemo(() => {
    if (fieldGroups.length === 0) {
      return [{name: '', fields: activeConfig.fields}];
    }
    const visibleGroups =
      activeGroup === 'Todos' ? fieldGroups : fieldGroups.filter((g) => g === activeGroup);
    return visibleGroups.map((name) => ({
      name,
      fields: activeConfig.fields.filter((f) => f.group === name),
    }));
  }, [activeConfig, activeGroup, fieldGroups]);

  const handleChangeStudyType = (nextType: UltrasoundStudyType) => {
    setStudyType(nextType);
    const nextCfg = STUDY_TYPE_CONFIGS.find((c) => c.id === nextType);
    if (nextCfg) {
      setTransducer(nextCfg.recommendedTransducer);
    }
    setParameters({});
    setInterpretation(null);
    setSavedNotice(null);
    setError(null);
    setGuideOverrides({});
    setActiveGroup('Todos');
  };

  const isFieldGuideOpen = (key: string) =>
    guideOverrides[key] !== undefined ? guideOverrides[key] : showAllGuides;

  const toggleFieldGuide = (key: string) => {
    setGuideOverrides((prev) => ({
      ...prev,
      [key]: !(prev[key] !== undefined ? prev[key] : showAllGuides),
    }));
  };

  const handleToggleAllGuides = () => {
    setShowAllGuides((prev) => !prev);
    setGuideOverrides({});
  };

  const updateParam = (key: string, value: string, type: 'number' | 'select' | 'text') => {
    setSavedNotice(null);
    setParameters((prev) => {
      const next = {...prev};
      if (value === '') {
        delete next[key];
      } else if (type === 'number') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) {
          next[key] = parsed;
        }
      } else {
        next[key] = value;
      }
      return next;
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = CLINICAL_CASE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyType(preset.studyType);
    setPatientLabel(preset.patientLabel);
    setIndication(preset.indication);
    setTransducer(preset.transducer);
    setWindowQuality(preset.windowQuality);
    setParameters({...preset.parameters});
    setInterpretation(null);
    setSavedNotice(null);
    setError(null);
    setActiveGroup('Todos');
    onClearEditing?.();
  };

  const handleReset = () => {
    setPatientLabel('');
    setIndication('');
    setStudyDate(new Date().toISOString().slice(0, 10));
    setParameters({});
    setInterpretation(null);
    setSavedNotice(null);
    setError(null);
    onClearEditing?.();
  };

  const handleInterpret = async () => {
    setError(null);
    setSavedNotice(null);

    if (filledCount === 0) {
      setError('Ingresa al menos un parámetro ecográfico o carga un caso educativo antes de interpretar.');
      return;
    }

    setInterpreting(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/interpret-study', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${idToken}`},
        body: JSON.stringify({
          studyType: activeConfig.label,
          patientLabel: patientLabel || 'Estudio sin etiqueta',
          indication: indication || `Evaluación ${activeConfig.label.toLowerCase()}`,
          transducer,
          windowQuality,
          parameters,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'No se pudo interpretar el estudio.');
        return;
      }

      if (data?.interpretation) {
        setInterpretation(data.interpretation as StudyInterpretation);
      } else {
        setError('La respuesta del servidor no incluyó la interpretación esperada.');
      }
    } catch {
      setError('Error de red al conectar con el servicio de interpretación. Verifica tu conexión.');
    } finally {
      setInterpreting(false);
    }
  };

  const handleSave = async () => {
    setError(null);
    setSavedNotice(null);

    if (!interpretation) {
      setError('Primero pulsa "Interpretar estudio" para generar la conclusión antes de guardarlo en tu cuenta.');
      return;
    }

    if (!user.emailVerified) {
      setError('Para guardar estudios en la nube, verifica tu correo electrónico o inicia sesión con Google.');
      return;
    }

    setSaving(true);
    try {
      const studyId = await saveEchoStudy({
        ownerId: user.uid,
        patientLabel: patientLabel || `${activeConfig.shortLabel} · ${studyDate}`,
        indication: indication || activeConfig.label,
        transducer,
        studyDate,
        overallStatus: interpretation.overallStatus || 'normal',
        conclusion: interpretation.conclusionPrincipal,
        parameters: {
          ...parameters,
          tipoEstudio: activeConfig.label,
        },
        interpretation,
        existingStudyId: editingStudy?.id,
      });
      setSavedNotice('Estudio guardado correctamente en el historial de tu cuenta.');
      onStudySaved(studyId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el estudio.';
      try {
        const parsed = JSON.parse(msg);
        setError(parsed.error || msg);
      } catch {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const sectionA = interpretation?.evaluacionEstructural || interpretation?.funcionSistolica;
  const sectionB = interpretation?.biometriaYMedidas || interpretation?.funcionDiastolica;
  const sectionC = interpretation?.evaluacionDoppler || interpretation?.evaluacionValvular;
  const sectionD = interpretation?.hallazgosAsociados || interpretation?.cavidadesYHemodinamia;

  const isLegacyCardiac = Boolean(
    interpretation && !interpretation.evaluacionEstructural && interpretation.funcionSistolica
  );

  const handleCopyReport = async () => {
    if (!interpretation) return;
    const text = [
      `INFORME ECOGRÁFICO (${activeConfig.label}) — EcoGuía`,
      `Caso: ${patientLabel || 'Sin etiqueta'} | Fecha: ${studyDate}`,
      `Indicación: ${indication || 'No especificada'}`,
      `Transductor: ${transducer}`,
      `Clasificación: ${getStatusLabelText(interpretation.overallStatus)}`,
      ``,
      `CONCLUSIÓN PRINCIPAL: ${interpretation.conclusionPrincipal}`,
      ``,
      `RESUMEN: ${interpretation.resumenEjecutivo}`,
      `${isLegacyCardiac ? 'FUNCIÓN SISTÓLICA' : 'EVALUACIÓN ESTRUCTURAL'}: ${sectionA || ''}`,
      `${isLegacyCardiac ? 'FUNCIÓN DIASTÓLICA' : 'BIOMETRÍA Y MEDIDAS'}: ${sectionB || ''}`,
      `${isLegacyCardiac ? 'EVALUACIÓN VALVULAR' : 'EVALUACIÓN DOPPLER'}: ${sectionC || ''}`,
      `${isLegacyCardiac ? 'CAVIDADES Y HEMODINAMIA' : 'HALLAZGOS ASOCIADOS'}: ${sectionD || ''}`,
      ``,
      `RECOMENDACIONES:`,
      ...interpretation.recomendaciones.map((r) => `- ${r}`),
      ``,
      `LIMITACIONES: ${interpretation.limitaciones}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-cyan-800">
            Evaluación diagnóstica asistida por IA
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {editingStudy ? 'Revisar o actualizar estudio' : 'Hacer nuevo estudio'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Selecciona el área ecográfica, ingresa los parámetros medidos (o carga un caso educativo) y pulsa <strong className="font-semibold text-slate-800">Interpretar estudio</strong> para determinar la conclusión.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Limpiar formulario
        </button>
      </div>

      {/* Modality selector */}
      <div className="space-y-2.5">
        <span className="text-xs font-medium text-slate-500">Tipo de estudio ecográfico</span>
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
          {STUDY_TYPE_CONFIGS.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              onClick={() => handleChangeStudyType(cfg.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studyType === cfg.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cfg.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Educational Presets Strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium mr-1">Cargar caso educativo:</span>
        {CLINICAL_CASE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-cyan-700 hover:text-cyan-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid xl:grid-cols-12 gap-8 items-start">
        {/* Form column */}
        <div className="xl:col-span-7 space-y-6">
          {/* Basic metadata */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Datos del estudio
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="patient-label" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Etiqueta del caso (anonimizada)
                </label>
                <input
                  id="patient-label"
                  type="text"
                  maxLength={80}
                  value={patientLabel}
                  onChange={(e) => setPatientLabel(e.target.value)}
                  placeholder="Ej. Caso clínico 04"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                />
              </div>
              <div>
                <label htmlFor="study-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Fecha del estudio
                </label>
                <input
                  id="study-date"
                  type="date"
                  value={studyDate}
                  onChange={(e) => setStudyDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="indication" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Indicación clínica
                </label>
                <input
                  id="indication"
                  type="text"
                  maxLength={240}
                  value={indication}
                  onChange={(e) => setIndication(e.target.value)}
                  placeholder="Ej. Dolor en hipocondrio derecho, control tiroideo, sospecha TVP..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                />
              </div>
              <div>
                <label htmlFor="transducer" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Transductor utilizado
                </label>
                <select
                  id="transducer"
                  value={transducer}
                  onChange={(e) => setTransducer(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                >
                  {TRANSDUCERS.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="window-quality" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Calidad de ventana acústica
                </label>
                <select
                  id="window-quality"
                  value={windowQuality}
                  onChange={(e) => setWindowQuality(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                >
                  <option value="Óptima">Óptima</option>
                  <option value="Buena">Buena</option>
                  <option value="Regular">Regular</option>
                  <option value="Limitada por gas/ventana">Limitada por gas/ventana</option>
                </select>
              </div>
            </div>
          </section>

          {/* Dynamic Parameters for selected modality */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Parámetros de {activeConfig.label.toLowerCase()}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeConfig.description}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleAllGuides}
                  aria-pressed={showAllGuides}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-700 hover:text-cyan-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-cyan-800" />
                  {showAllGuides ? 'Ocultar guías' : 'Mostrar guías'}
                </button>
                <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                  {filledCount} ingresados
                </span>
              </div>
            </div>

            {fieldGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => setActiveGroup('Todos')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeGroup === 'Todos'
                      ? 'border-cyan-800 bg-cyan-800 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  Todos ({activeConfig.fields.length})
                </button>
                {fieldGroups.map((groupName) => {
                  const shortName =
                    groupName.includes('Urgencias')
                      ? 'Urgencias (BLUE/FAST/eFAST/RUSH)'
                      : groupName.includes('VExUS')
                      ? 'VExUS'
                      : groupName.includes('Hemodinamia')
                      ? 'Hemodinamia · VI/VD · TEP'
                      : groupName;
                  const count = activeConfig.fields.filter((f) => f.group === groupName).length;
                  const isActive = activeGroup === groupName;
                  return (
                    <button
                      key={groupName}
                      type="button"
                      onClick={() => setActiveGroup(groupName)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-cyan-800 bg-cyan-800 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {shortName} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-8">
              {groupedFields.map((section) => (
                <div key={section.name || 'default'} className="space-y-4">
                  {section.name && (
                    <div className="pb-2 border-b border-slate-200/80">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {section.name}
                      </h4>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-5 items-start">
                    {section.fields.map((field) => {
                      const rawValue = parameters[field.key];
                      const strValue = rawValue !== undefined ? String(rawValue) : '';
                      const isWide = field.type === 'text';
                      const guideOpen = isFieldGuideOpen(field.key);
                      const guideId = `guide-${field.key}`;

                      return (
                        <div key={field.key} className={isWide ? 'sm:col-span-2' : ''}>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label
                              htmlFor={`param-${field.key}`}
                              className="block text-xs font-medium text-slate-700 leading-snug"
                            >
                              {field.label}
                              {field.unit ? (
                                <span className="text-slate-400 font-mono ml-1">({field.unit})</span>
                              ) : null}
                            </label>
                            <button
                              type="button"
                              onClick={() => toggleFieldGuide(field.key)}
                              aria-expanded={guideOpen}
                              aria-controls={guideId}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                guideOpen
                                  ? 'text-cyan-800 hover:text-cyan-950'
                                  : 'text-slate-500 hover:text-cyan-800'
                              }`}
                            >
                              <Info className="w-3 h-3 shrink-0" />
                              {guideOpen ? 'Ocultar' : '¿Cómo?'}
                            </button>
                          </div>
                          {field.type === 'select' ? (
                            <select
                              id={`param-${field.key}`}
                              value={strValue}
                              onChange={(e) => updateParam(field.key, e.target.value, 'select')}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                            >
                              <option value="">Sin especificar</option>
                              {field.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === 'text' ? (
                            <textarea
                              id={`param-${field.key}`}
                              rows={3}
                              maxLength={300}
                              value={strValue}
                              onChange={(e) => updateParam(field.key, e.target.value, 'text')}
                              placeholder={field.placeholder}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                            />
                          ) : (
                            <input
                              id={`param-${field.key}`}
                              type="number"
                              inputMode="decimal"
                              min={field.min}
                              max={field.max}
                              step={field.step}
                              value={strValue}
                              onChange={(e) => updateParam(field.key, e.target.value, 'number')}
                              placeholder={field.placeholder}
                              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                            />
                          )}
                          {field.reference && (
                            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                              {field.reference}
                            </p>
                          )}
                          {guideOpen && (
                            <div
                              id={guideId}
                              className="mt-2 rounded-lg border border-slate-200/90 bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-600 space-y-1.5"
                            >
                              <p className="text-slate-700">{field.guideSummary}</p>
                              <p className="font-semibold text-slate-800 pt-0.5">
                                {field.guideTitle || 'Cómo se realiza'}
                              </p>
                              <ul className="list-disc list-inside space-y-1 marker:text-cyan-700">
                                {field.guideSteps.map((step, idx) => {
                                  const colonIdx = step.indexOf(':');
                                  const hasPrefix = colonIdx > 0 && colonIdx <= 32;
                                  return (
                                    <li key={idx}>
                                      {hasPrefix ? (
                                        <>
                                          <span className="font-medium text-slate-800">
                                            {step.slice(0, colonIdx + 1)}
                                          </span>
                                          {step.slice(colonIdx + 1)}
                                        </>
                                      ) : (
                                        step
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleInterpret}
              disabled={interpreting || filledCount === 0}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-800 text-white text-sm font-semibold px-6 py-2.5 hover:bg-cyan-900 disabled:opacity-55 transition-colors cursor-pointer"
            >
              {interpreting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Interpretando estudio...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Interpretar estudio
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !interpretation}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-slate-800 disabled:opacity-45 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Guardar en mi cuenta
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        {/* AI Interpretation Output Panel */}
        <aside className="xl:col-span-5 xl:sticky xl:top-24">
          {!interpretation && !interpreting && (
            <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Conclusión del estudio
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Cuando completes los parámetros de <strong className="text-slate-900">{activeConfig.label.toLowerCase()}</strong>, pulsa <strong className="text-slate-900">Interpretar estudio</strong> para recibir el análisis estructurado y las recomendaciones.
              </p>
            </div>
          )}

          {interpreting && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-800" />
                <span className="text-sm font-medium text-slate-900">
                  Analizando {filledCount} parámetros ({activeConfig.shortLabel})...
                </span>
              </div>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-5/6" />
                <div className="h-24 bg-slate-100 rounded w-full mt-4" />
              </div>
            </div>
          )}

          {interpretation && !interpreting && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <StatusLabel status={interpretation.overallStatus} />
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copiar informe
                      </>
                    )}
                  </button>
                </div>

                <h3 className="text-xl font-bold text-slate-900 leading-snug">
                  {interpretation.conclusionPrincipal}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {interpretation.resumenEjecutivo}
                </p>
              </div>

              {interpretation.alertasCriticas?.length > 0 && (
                <div className="px-6 py-4 bg-red-50 border-b border-red-200">
                  <div className="flex items-center gap-2 text-xs font-semibold text-red-900 mb-1.5">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    Alertas prioritarias
                  </div>
                  <ul className="space-y-1 text-xs text-red-900 leading-relaxed list-disc list-inside">
                    {interpretation.alertasCriticas.map((alerta, i) => (
                      <li key={i}>{alerta}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-6 space-y-5 text-sm">
                <div className="grid gap-4 divide-y divide-slate-100">
                  {sectionA && (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500">
                        {isLegacyCardiac ? 'Función sistólica' : 'Evaluación estructural'}
                      </h4>
                      <p className="mt-1 text-slate-800 leading-relaxed">{sectionA}</p>
                    </div>
                  )}
                  {sectionB && (
                    <div className="pt-4">
                      <h4 className="text-xs font-semibold text-slate-500">
                        {isLegacyCardiac ? 'Función diastólica' : 'Biometría y medidas'}
                      </h4>
                      <p className="mt-1 text-slate-800 leading-relaxed">{sectionB}</p>
                    </div>
                  )}
                  {sectionC && (
                    <div className="pt-4">
                      <h4 className="text-xs font-semibold text-slate-500">
                        {isLegacyCardiac ? 'Evaluación valvular' : 'Evaluación Doppler'}
                      </h4>
                      <p className="mt-1 text-slate-800 leading-relaxed">{sectionC}</p>
                    </div>
                  )}
                  {sectionD && (
                    <div className="pt-4">
                      <h4 className="text-xs font-semibold text-slate-500">
                        {isLegacyCardiac ? 'Cavidades y hemodinamia' : 'Hallazgos asociados'}
                      </h4>
                      <p className="mt-1 text-slate-800 leading-relaxed">{sectionD}</p>
                    </div>
                  )}
                </div>

                {interpretation.hallazgosClave?.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-slate-500 mb-3">
                      Parámetros destacados
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3 font-medium">Parámetro</th>
                            <th className="py-2 pr-3 font-medium">Valor</th>
                            <th className="py-2 font-medium">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {interpretation.hallazgosClave.map((h, i) => (
                            <tr key={i}>
                              <td className="py-2.5 pr-3 font-medium text-slate-800 align-top">
                                <div>{h.parametro}</div>
                                <div className="font-normal text-slate-500 mt-0.5">{h.interpretacion}</div>
                              </td>
                              <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-900 whitespace-nowrap align-top">
                                {h.valor}
                              </td>
                              <td className="py-2.5 whitespace-nowrap align-top">
                                <StatusLabel status={h.estado} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {interpretation.recomendaciones?.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-slate-500 mb-2">
                      Recomendaciones y seguimiento
                    </h4>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed list-disc list-inside text-xs">
                      {interpretation.recomendaciones.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                  <strong className="font-medium text-slate-700">Limitaciones: </strong>
                  {interpretation.limitaciones}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
