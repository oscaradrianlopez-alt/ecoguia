import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Compass,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import {PRACTICE_SECTIONS} from '../data/practiceGuides';
import {EchoViewDiagram} from './EchoDiagrams';

const PROGRESS_STORAGE_KEY = 'ecoguia_practice_progress_v1';

interface PracticeProgress {
  completedSteps: Record<string, boolean>;
  answeredQuizzes: Record<string, number>;
}

function loadProgress(): PracticeProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {completedSteps: {}, answeredQuizzes: {}};
    const parsed = JSON.parse(raw);
    return {
      completedSteps: parsed.completedSteps || {},
      answeredQuizzes: parsed.answeredQuizzes || {},
    };
  } catch {
    return {completedSteps: {}, answeredQuizzes: {}};
  }
}

export const PracticeView: React.FC = () => {
  const [selectedId, setSelectedId] = useState(PRACTICE_SECTIONS[0].id);
  const [groupFilter, setGroupFilter] = useState<string>('Todas');
  const [progress, setProgress] = useState<PracticeProgress>(loadProgress);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const groups = ['Todas', 'Abdomen y Pelvis', 'Superficial y Vascular', 'Tórax y Corazón', 'Crítico y Urgencias', 'Fundamentos'];

  const visibleSections = useMemo(() => {
    if (groupFilter === 'Todas') return PRACTICE_SECTIONS;
    return PRACTICE_SECTIONS.filter((s) => s.windowGroup === groupFilter);
  }, [groupFilter]);

  const activeSection = useMemo(
    () => PRACTICE_SECTIONS.find((s) => s.id === selectedId) || PRACTICE_SECTIONS[0],
    [selectedId]
  );

  const sectionCompletedCount = activeSection.steps.filter(
    (_, idx) => progress.completedSteps[`${activeSection.id}_${idx}`]
  ).length;

  const totalCompletedSteps = Object.values(progress.completedSteps).filter(Boolean).length;
  const totalSteps = PRACTICE_SECTIONS.reduce((acc, s) => acc + s.steps.length, 0);
  const quizzesCorrect = PRACTICE_SECTIONS.filter(
    (s) => progress.answeredQuizzes[s.id] === s.quiz.correctIndex
  ).length;

  const toggleStep = (sectionId: string, stepIndex: number) => {
    const key = `${sectionId}_${stepIndex}`;
    setProgress((prev) => ({
      ...prev,
      completedSteps: {
        ...prev.completedSteps,
        [key]: !prev.completedSteps[key],
      },
    }));
  };

  const selectQuizOption = (sectionId: string, optionIdx: number) => {
    setProgress((prev) => ({
      ...prev,
      answeredQuizzes: {
        ...prev.answeredQuizzes,
        [sectionId]: optionIdx,
      },
    }));
  };

  const resetProgress = () => {
    setProgress({completedSteps: {}, answeredQuizzes: {}});
  };

  const selectedAnswer = progress.answeredQuizzes[activeSection.id];
  const hasAnswered = selectedAnswer !== undefined;
  const isCorrect = hasAnswered && selectedAnswer === activeSection.quiz.correctIndex;

  return (
    <div className="space-y-8">
      {/* Header & progress summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-cyan-800">
            Entrenamiento paso a paso
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Practicar por tipo de estudio ecográfico
          </h1>
          <p className="mt-2 text-base text-slate-600 leading-relaxed">
            Revisa cómo se realiza cada estudio (abdomen, renal, obstetricia, vascular, tiroides, pulmón/eFAST, corazón y Doppler) con imágenes ilustrativas, orientación del transductor y autoevaluación.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="text-xs text-slate-500">Pasos completados</div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums">
              {totalCompletedSteps} / {totalSteps}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <div className="text-xs text-slate-500">Autoevaluaciones</div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums">
              {quizzesCorrect} / {PRACTICE_SECTIONS.length}
            </div>
          </div>
          {(totalCompletedSteps > 0 || Object.keys(progress.answeredQuizzes).length > 0) && (
            <button
              type="button"
              onClick={resetProgress}
              title="Reiniciar progreso de práctica"
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Group Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit" role="group" aria-label="Filtrar ventanas">
        {groups.map((grp) => (
          <button
            key={grp}
            type="button"
            onClick={() => {
              setGroupFilter(grp);
              const matching =
                grp === 'Todas'
                  ? PRACTICE_SECTIONS
                  : PRACTICE_SECTIONS.filter((s) => s.windowGroup === grp);
              if (matching.length > 0 && !matching.some((m) => m.id === selectedId)) {
                setSelectedId(matching[0].id);
              }
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              groupFilter === grp
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {grp}
          </button>
        ))}
      </div>

      {/* Two-zone layout: Section Index + Active Interactive Stage */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Navigation List */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="divide-y divide-slate-100">
            {visibleSections.map((sec) => {
              const active = sec.id === activeSection.id;
              const doneSteps = sec.steps.filter(
                (_, idx) => progress.completedSteps[`${sec.id}_${idx}`]
              ).length;
              const quizPassed = progress.answeredQuizzes[sec.id] === sec.quiz.correctIndex;

              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedId(sec.id)}
                  className={`w-full text-left px-5 py-4 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-50/70 text-slate-900'
                      : 'bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                      <span className={active ? 'text-cyan-800 font-semibold' : ''}>{sec.orderLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sec.windowGroup}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {doneSteps}/{sec.steps.length}
                      </span>
                      {quizPassed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 inline" />
                        </>
                      )}
                    </div>
                    <div className={`mt-1 text-sm leading-snug ${active ? 'font-semibold text-slate-900' : 'font-medium'}`}>
                      {sec.title}
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 mt-1 ${active ? 'text-cyan-700' : 'text-slate-300'}`} />
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Detail Stage */}
        <article className="lg:col-span-8 space-y-8">
          {/* Header & Media */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-slate-200">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-cyan-800">{activeSection.orderLabel}. {activeSection.windowGroup}</span>
                <span aria-hidden="true">·</span>
                <span>{activeSection.transducer}</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {activeSection.title}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                {activeSection.objective}
              </p>

              {/* Probe & Position metadata strip */}
              <div className="mt-6 grid sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm">
                <div className="flex items-start gap-2.5">
                  <Compass className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-500">Dirección de la marca</div>
                    <div className="mt-0.5 font-medium text-slate-900">{activeSection.markerDirection}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-500">Posición del paciente</div>
                    <div className="mt-0.5 font-medium text-slate-900">{activeSection.patientPosition}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Stage */}
            <div className="p-6 sm:p-8 bg-slate-50/60">
              {activeSection.imageUrl && !failedImages[activeSection.id] ? (
                <div className={activeSection.secondaryImageUrl ? 'grid sm:grid-cols-2 gap-4' : ''}>
                  <figure className="space-y-2">
                    <div className="aspect-[4/3] max-h-[380px] w-full mx-auto rounded-xl overflow-hidden bg-[#0B1117] border border-slate-200">
                      <img
                        src={activeSection.imageUrl}
                        alt={activeSection.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({...prev, [activeSection.id]: true}))
                        }
                        className="w-full h-full object-contain"
                      />
                    </div>
                    {activeSection.imageCaption && (
                      <figcaption className="text-xs text-slate-600 text-center leading-relaxed">
                        {activeSection.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                  {activeSection.secondaryImageUrl && (
                    <figure className="space-y-2">
                      <div className="aspect-[4/3] max-h-[380px] w-full mx-auto rounded-xl overflow-hidden bg-[#0B1117] border border-slate-200">
                        <img
                          src={activeSection.secondaryImageUrl}
                          alt={activeSection.secondaryImageCaption || activeSection.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      {activeSection.secondaryImageCaption && (
                        <figcaption className="text-xs text-slate-600 text-center leading-relaxed">
                          {activeSection.secondaryImageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}
                </div>
              ) : (
                <div className="aspect-[4/3] max-h-[380px] w-full mx-auto">
                  <EchoViewDiagram type={activeSection.svgType || 'abdominal'} />
                </div>
              )}
            </div>
          </div>

          {/* Step-by-step interactive checklist */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900">
                Cómo se realiza paso a paso
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {sectionCompletedCount} / {activeSection.steps.length} completados
              </span>
            </div>

            <ol className="mt-4 divide-y divide-slate-100">
              {activeSection.steps.map((step, idx) => {
                const checked = Boolean(progress.completedSteps[`${activeSection.id}_${idx}`]);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleStep(activeSection.id, idx)}
                      className="w-full py-3.5 flex items-start gap-3.5 text-left group cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-cyan-700 border-cyan-700 text-white'
                            : 'border-slate-300 bg-white group-hover:border-cyan-600'
                        }`}
                      >
                        {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                      <span className={`text-sm leading-relaxed ${checked ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                        <strong className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          {idx + 1}.
                        </strong>
                        {step}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Structures, Measurements & Pitfalls */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Estructuras visualizadas
              </h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {activeSection.structuresVisible.map((st) => (
                  <li key={st} className="leading-relaxed pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {st}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Mediciones obtenidas
              </h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {activeSection.measurementsObtained.map((m) => (
                  <li key={m} className="leading-relaxed pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Common pitfalls */}
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              Errores frecuentes que debes evitar
            </div>
            <ul className="mt-3 space-y-2 text-sm text-amber-950/85 leading-relaxed list-disc list-inside">
              {activeSection.commonPitfalls.map((pitfall) => (
                <li key={pitfall}>{pitfall}</li>
              ))}
            </ul>
          </div>

          {/* Interactive Quiz */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="text-xs font-medium text-cyan-800">
              Autoevaluación rápida
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
              {activeSection.quiz.question}
            </h3>

            <div className="space-y-2.5">
              {activeSection.quiz.options.map((opt, idx) => {
                const isThisSelected = selectedAnswer === idx;
                const isThisCorrect = idx === activeSection.quiz.correctIndex;
                let style = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                if (hasAnswered) {
                  if (isThisCorrect) {
                    style = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-medium';
                  } else if (isThisSelected && !isThisCorrect) {
                    style = 'border-red-500 bg-red-50 text-red-900';
                  } else {
                    style = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectQuizOption(activeSection.id, idx)}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer min-h-[44px] ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <div
                className={`p-4 rounded-lg border text-sm leading-relaxed ${
                  isCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                <div className="font-semibold mb-1">
                  {isCorrect ? 'Respuesta correcta' : 'Revisa este concepto'}
                </div>
                <p>{activeSection.quiz.explanation}</p>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
};
