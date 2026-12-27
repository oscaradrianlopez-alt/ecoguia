import React, {useMemo, useState} from 'react';
import {
  ArrowUpRight,
  FilePlus2,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {ClinicalStatus, EchoStudyRecord} from '../types/echo';
import {StatusLabel} from './StatusIndicator';

interface HistoryViewProps {
  studies: EchoStudyRecord[];
  loading: boolean;
  onDelete: (studyId: string) => Promise<void>;
  onOpenStudy: (study: EchoStudyRecord) => void;
  onCreateNew: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  studies,
  loading,
  onDelete,
  onOpenStudy,
  onCreateNew,
}) => {
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ClinicalStatus>('all');
  const [selectedStudy, setSelectedStudy] = useState<EchoStudyRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredStudies = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return studies.filter((s) => {
      if (statusFilter !== 'all' && s.overallStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.patientLabel.toLowerCase().includes(q) ||
        s.indication.toLowerCase().includes(q) ||
        s.conclusion.toLowerCase().includes(q)
      );
    });
  }, [studies, searchText, statusFilter]);

  const handleConfirmDelete = async (studyId: string) => {
    setDeletingId(studyId);
    try {
      await onDelete(studyId);
      if (selectedStudy?.id === studyId) setSelectedStudy(null);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-cyan-800">
            Archivo personal sincronizado
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Historial de estudios guardados
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Consulta tus interpretaciones previas, reutiliza mediciones o elimina registros antiguos.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          Hacer nuevo estudio
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por caso, indicación o conclusión..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            {id: 'all', label: 'Todos'},
            {id: 'normal', label: 'Normal'},
            {id: 'limite', label: 'Limítrofe'},
            {id: 'alterado', label: 'Alterado'},
            {id: 'critico', label: 'Crítico'},
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id as 'all' | ClinicalStatus)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-800" />
          Cargando estudios de tu cuenta...
        </div>
      ) : filteredStudies.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {studies.length === 0
              ? 'Aún no tienes estudios guardados'
              : 'Sin resultados para este filtro'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            {studies.length === 0
              ? 'Realiza tu primer estudio, genera la interpretación con IA y guárdalo para verlo aquí.'
              : 'Prueba cambiando el texto de búsqueda o el filtro de clasificación clínica.'}
          </p>
          {studies.length === 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-cyan-800 text-white text-sm font-medium px-5 py-2.5 hover:bg-cyan-900 transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              Crear primer estudio
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
          {filteredStudies.map((study) => (
            <div
              key={study.id}
              className="p-5 sm:p-6 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                  <StatusLabel status={study.overallStatus} />
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{study.studyDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{study.transducer}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudy(study)}
                  className="text-left group block w-full cursor-pointer"
                >
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-cyan-800 transition-colors">
                    {study.patientLabel}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600 line-clamp-2">
                    {study.conclusion}
                  </p>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedStudy(study)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Ver informe
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {confirmDeleteId === study.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === study.id}
                      onClick={() => handleConfirmDelete(study.id)}
                      className="rounded-lg bg-red-600 text-white px-3 py-2 text-xs font-medium hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === study.id ? 'Borrando...' : 'Confirmar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(study.id)}
                    aria-label="Eliminar estudio"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedStudy && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="study-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <StatusLabel status={selectedStudy.overallStatus} />
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedStudy.studyDate}</span>
                </div>
                <h2 id="study-modal-title" className="mt-1.5 text-xl font-bold text-slate-900">
                  {selectedStudy.patientLabel}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {selectedStudy.indication} · {selectedStudy.transducer}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudy(null)}
                aria-label="Cerrar detalle"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-500">Conclusión principal</h3>
                <p className="mt-1 font-medium text-slate-900 leading-relaxed">
                  {selectedStudy.conclusion}
                </p>
              </div>

              {selectedStudy.interpretation?.resumenEjecutivo && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Resumen clínico</h3>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {selectedStudy.interpretation.resumenEjecutivo}
                  </p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500">
                    {selectedStudy.interpretation?.evaluacionEstructural ? 'Evaluación estructural' : 'Función sistólica'}
                  </h4>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {selectedStudy.interpretation?.evaluacionEstructural || selectedStudy.interpretation?.funcionSistolica}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500">
                    {selectedStudy.interpretation?.biometriaYMedidas ? 'Biometría y medidas' : 'Función diastólica'}
                  </h4>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {selectedStudy.interpretation?.biometriaYMedidas || selectedStudy.interpretation?.funcionDiastolica}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500">
                    {selectedStudy.interpretation?.evaluacionDoppler ? 'Evaluación Doppler' : 'Evaluación valvular'}
                  </h4>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {selectedStudy.interpretation?.evaluacionDoppler || selectedStudy.interpretation?.evaluacionValvular}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500">
                    {selectedStudy.interpretation?.hallazgosAsociados ? 'Hallazgos asociados' : 'Cavidades y hemodinamia'}
                  </h4>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {selectedStudy.interpretation?.hallazgosAsociados || selectedStudy.interpretation?.cavidadesYHemodinamia}
                  </p>
                </div>
              </div>

              {selectedStudy.parameters && Object.keys(selectedStudy.parameters).length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-500 mb-2">
                    Parámetros registrados
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {Object.entries(selectedStudy.parameters).map(([k, v]) => (
                      <div key={k} className="bg-slate-50 border border-slate-100 rounded-lg p-2">
                        <div className="text-slate-500 font-mono truncate">{k}</div>
                        <div className="font-mono font-medium text-slate-900 tabular-nums truncate">
                          {String(v)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  onOpenStudy(selectedStudy);
                  setSelectedStudy(null);
                }}
                className="rounded-lg bg-cyan-800 text-white text-sm font-medium px-4 py-2 hover:bg-cyan-900 transition-colors cursor-pointer"
              >
                Abrir en editor
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudy(null)}
                className="rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium px-4 py-2 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
