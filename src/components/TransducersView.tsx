import React, {useMemo, useState} from 'react';
import {ArrowRight, Check, Info} from 'lucide-react';
import {
  ACOUSTIC_PRINCIPLES,
  CLINICAL_QUICK_SELECTIONS,
  TRANSDUCERS,
} from '../data/transducers';
import {BeamShapeIcon} from './EchoDiagrams';

interface TransducersViewProps {
  onStartStudy?: (transducerName?: string) => void;
  onGoToPractice?: () => void;
  compactHeader?: boolean;
}

const APP_FILTERS = [
  {id: 'all', label: 'Todos'},
  {id: 'abdomen', label: 'Abdomen / Renal'},
  {id: 'vascular', label: 'Vascular'},
  {id: 'superficial', label: 'Tiroides / Partes blandas'},
  {id: 'obstetrica', label: 'Obstetricia / Ginecol.'},
  {id: 'cardiaco', label: 'Corazón'},
  {id: 'urgencias', label: 'Urgencias / eFAST'},
  {id: 'msk', label: 'MSK'},
  {id: 'pediatria', label: 'Pediatría'},
];

export const TransducersView: React.FC<TransducersViewProps> = ({
  onStartStudy,
  onGoToPractice,
  compactHeader = false,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState(CLINICAL_QUICK_SELECTIONS[0].id);
  const [activeFilter, setActiveFilter] = useState('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeSelection = useMemo(
    () => CLINICAL_QUICK_SELECTIONS.find((s) => s.id === selectedScenarioId) || CLINICAL_QUICK_SELECTIONS[0],
    [selectedScenarioId]
  );

  const recommendedTransducer = useMemo(
    () => TRANSDUCERS.find((t) => t.id === activeSelection.recommendedId) || TRANSDUCERS[0],
    [activeSelection]
  );

  const filteredTransducers = useMemo(() => {
    if (activeFilter === 'all') return TRANSDUCERS;
    return TRANSDUCERS.filter((t) => t.applicationKeys.includes(activeFilter));
  }, [activeFilter]);

  return (
    <div className="space-y-12">
      {!compactHeader && (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-cyan-800 tracking-normal">
              Fundamentos de ultrasonido diagnóstico
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Tipos de transductores y guía rápida de selección
            </h1>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Elegir la sonda correcta determina la penetración, la resolución y la calidad diagnóstica en abdomen, vascular, tiroides, obstetricia, pulmón, musculoesquelético y corazón.
            </p>
          </div>
          {onGoToPractice && (
            <button
              type="button"
              onClick={onGoToPractice}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 text-white text-sm font-medium px-5 py-2.5 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ir a practicar ventanas
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Quick Selector by Clinical Application */}
      <section aria-labelledby="quick-selector-heading" className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            01. Selector rápido por aplicación clínica
          </p>
          <h2 id="quick-selector-heading" className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            ¿Qué estudio necesitas realizar ahora?
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Selecciona el escenario clínico para obtener el transductor recomendado, rango de frecuencia y ajuste inicial.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 items-stretch">
          {/* Scenario buttons */}
          <div className="lg:col-span-5 divide-y divide-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200">
            {CLINICAL_QUICK_SELECTIONS.map((item) => {
              const isSelected = item.id === activeSelection.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedScenarioId(item.id)}
                  className={`w-full text-left px-6 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer min-h-[52px] ${
                    isSelected
                      ? 'bg-cyan-50/70 text-slate-900'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-sm leading-snug ${isSelected ? 'font-semibold text-cyan-950' : 'font-medium'}`}>
                    {item.scenario}
                  </span>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected ? 'text-cyan-700 translate-x-0.5' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Recommendation detail panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-slate-50/40">
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-cyan-800">
                    Transductor recomendado
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
                    {recommendedTransducer.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {activeSelection.secondaryNote}
                  </p>
                </div>
                <div className="w-32 h-20 shrink-0 rounded-lg bg-white border border-slate-200 p-2">
                  <BeamShapeIcon variant={recommendedTransducer.svgVariant} />
                </div>
              </div>

              <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-slate-200 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Frecuencia recomendada</dt>
                  <dd className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                    {activeSelection.frequencyChoice}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Profundidad inicial sugerida</dt>
                  <dd className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                    {activeSelection.depthGuide}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Forma del haz</dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {recommendedTransducer.beamShape}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Huella de contacto</dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {recommendedTransducer.footprint}
                  </dd>
                </div>
              </dl>

              <div className="flex items-start gap-2.5 pt-4 border-t border-slate-200 text-sm text-slate-700 leading-relaxed">
                <Info className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold text-slate-900">Consejo clínico:</strong>{' '}
                  {activeSelection.keyTip}
                </span>
              </div>
            </div>

            {onStartStudy && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartStudy(recommendedTransducer.name)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-800 text-white text-sm font-medium px-5 py-2.5 hover:bg-cyan-900 transition-colors cursor-pointer"
                >
                  Usar en nuevo estudio
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Catalog of Transducers */}
      <section aria-labelledby="catalog-heading" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              02. Catálogo ilustrado
            </p>
            <h2 id="catalog-heading" className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Principales sondas en ecografía clínica
            </h2>
          </div>

          {/* Interactive filter bar */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Filtrar transductores por uso">
            {APP_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === filter.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTransducers.map((probe) => {
            const hasImage = Boolean(probe.imageUrl) && !failedImages[probe.id];
            return (
              <article
                key={probe.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F4F6F8] border-b border-slate-200 overflow-hidden flex items-center justify-center">
                  {hasImage ? (
                    <img
                      src={probe.imageUrl}
                      alt={probe.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({...prev, [probe.id]: true}))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-6 flex items-center justify-center">
                      <BeamShapeIcon variant={probe.svgVariant} />
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums flex flex-wrap items-center gap-x-2">
                      <span>{probe.frequency}</span>
                      <span aria-hidden="true">·</span>
                      <span>Prof. {probe.penetrationDepth}</span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-semibold text-slate-900 leading-snug">
                      {probe.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {probe.beamShape} · {probe.footprint}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-700">
                    <div className="text-xs font-semibold text-slate-900">
                      Aplicaciones principales
                    </div>
                    <ul className="space-y-1">
                      {probe.applications.map((app) => (
                        <li key={app} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                          <Check className="w-3.5 h-3.5 text-cyan-700 shrink-0 mt-0.5" />
                          <span>{app}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto pt-4 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">Ajuste sugerido: </span>
                    {probe.presetTip}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Acoustic Principles */}
      <section aria-labelledby="principles-heading" className="pt-4 border-t border-slate-200">
        <div className="mb-6">
          <p className="text-xs font-medium text-slate-500">03. Principios físicos esenciales</p>
          <h2 id="principles-heading" className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Tres reglas para optimizar la imagen
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {ACOUSTIC_PRINCIPLES.map((item) => (
            <div key={item.title} className="space-y-2">
              <div className="text-xs font-mono font-medium text-cyan-800">
                {item.metric}
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
