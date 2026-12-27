import express, {type Request, type Response} from 'express';
import path from 'path';
import fs from 'fs';
import 'dotenv/config';
import {GoogleGenAI} from '@google/genai';
import {initializeApp, getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with {type: 'json'};

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

const INTERPRETATION_SCHEMA = {
  type: 'object',
  properties: {
    overallStatus: {
      type: 'string',
      enum: ['normal', 'limite', 'alterado', 'critico'],
      description: 'Clasificación global del estudio según los parámetros ingresados.',
    },
    conclusionPrincipal: {
      type: 'string',
      description: 'Conclusión diagnóstica principal en español, clara, concisa y clínicamente rigurosa.',
    },
    resumenEjecutivo: {
      type: 'string',
      description: 'Síntesis clínica integrada de hallazgos morfológicos, biométricos y Doppler.',
    },
    evaluacionEstructural: {
      type: 'string',
      description: 'Evaluación de ecogenicidad, morfología, contornos, paredes y arquitectura del órgano o región explorada.',
    },
    biometriaYMedidas: {
      type: 'string',
      description: 'Análisis de dimensiones, espesores, volúmenes o biometría fetal frente a valores de referencia.',
    },
    evaluacionDoppler: {
      type: 'string',
      description: 'Evaluación hemodinámica o de vascularización Doppler (color/espectral/pulsado/continuo) si aplica o se informó.',
    },
    hallazgosAsociados: {
      type: 'string',
      description: 'Líquido libre, ganglios, derrames, calcificaciones, sombra acústica o hallazgos incidentales relevantes.',
    },
    hallazgosClave: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          parametro: {type: 'string'},
          valor: {type: 'string'},
          estado: {type: 'string', enum: ['normal', 'limite', 'alterado', 'critico']},
          interpretacion: {type: 'string'},
        },
        required: ['parametro', 'valor', 'estado', 'interpretacion'],
      },
      description: 'Lista de parámetros relevantes evaluados frente a valores de referencia estándar.',
    },
    alertasCriticas: {
      type: 'array',
      items: {type: 'string'},
      description: 'Alertas clínicas urgentes o signos de alarma si existen (ej. líquido libre abundante/hemoperitoneo, taponamiento cardíaco, neumotórax/punto pulmonar, shock obstructivo o hipovolémico, signos de TEP agudo/signo D/McConnell/trombo en tránsito, congestión VExUS grado 3, bajo gasto IVT < 15 cm, aneurisma aórtico roto, TVP aguda, embarazo ectópico, hidronefrosis severa, colecistitis aguda).',
    },
    recomendaciones: {
      type: 'array',
      items: {type: 'string'},
      description: 'Recomendaciones prácticas de seguimiento, estudios complementarios o correlación clínica.',
    },
    limitaciones: {
      type: 'string',
      description: 'Parámetros faltantes que limitarían la precisión y aviso de correlación clínica.',
    },
  },
  required: [
    'overallStatus',
    'conclusionPrincipal',
    'resumenEjecutivo',
    'evaluacionEstructural',
    'biometriaYMedidas',
    'evaluacionDoppler',
    'hallazgosAsociados',
    'hallazgosClave',
    'alertasCriticas',
    'recomendaciones',
    'limitaciones',
  ],
};

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeParams(raw: unknown): Record<string, string | number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, string | number> = {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, 48);
  for (const [key, val] of entries) {
    if (!/^[a-zA-Z0-9_]{1,40}$/.test(key)) continue;
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
    } else if (typeof val === 'string') {
      const trimmed = val.trim().slice(0, 300);
      if (trimmed.length > 0) {
        out[key] = trimmed;
      }
    }
  }
  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({status: 'ok'});
  });

  const interpretHits = new Map<string, number[]>();
  app.post('/api/interpret-study', async (req: Request, res: Response) => {
    try {
      const authHeader = req.header('authorization') || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
      if (!idToken) { res.status(401).json({error: 'Inicia sesión para usar la interpretación con IA.'}); return; }
      if (!getApps().length) initializeApp({projectId: firebaseConfig.projectId});
      const decoded = await getAuth().verifyIdToken(idToken).catch(() => null);
      if (!decoded?.uid || !decoded.email_verified) { res.status(401).json({error: 'Sesión no válida o correo no verificado.'}); return; }
      const now = Date.now();
      const hits = (interpretHits.get(decoded.uid) || []).filter((t) => now - t < 60 * 60 * 1000);
      if (hits.length >= 20) { res.status(429).json({error: 'Límite de interpretaciones por hora alcanzado. Intenta más tarde.'}); return; }
      hits.push(now); interpretHits.set(decoded.uid, hits);
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'No se encontró GEMINI_API_KEY configurada en el servidor. Configúrala en Settings > Secrets.',
        });
        return;
      }

      const studyType = sanitizeString(req.body?.studyType, 80);
      const indication = sanitizeString(req.body?.indication, 240);
      const transducer = sanitizeString(req.body?.transducer, 80);
      const windowQuality = sanitizeString(req.body?.windowQuality, 60);
      const patientLabel = sanitizeString(req.body?.patientLabel, 80);
      const parameters = sanitizeParams(req.body?.parameters);

      if (Object.keys(parameters).length === 0) {
        res.status(400).json({
          error: 'Ingresa al menos un parámetro ecográfico antes de interpretar el estudio.',
        });
        return;
      }

      const systemInstruction = `Eres un médico especialista en ecografía clínica diagnóstica y cuidados críticos/urgencias (abdominal, renal/urológica, vascular Doppler, tiroides/partes blandas, obstétrica/ginecológica, pulmonar/eFAST, musculoesquelética, ecocardiografía y POCUS crítico/urgencias: BLUE, FAST, eFAST, RUSH, VExUS, hemodinamia, valoración de VD/VI, TEP, función ventricular y diastología).
Analiza los parámetros ecográficos proporcionados siguiendo las guías internacionales correspondientes según el tipo de estudio (ACR, SRU, TI-RADS, ISUOG, consenso BLUE/Lichtenstein, ACEP/WINFOCUS para FAST/eFAST/RUSH, Beaubien-Souligny para VExUS y ASE/EACVI para ecocardiografía y hemodinamia).
Reglas obligatorias:
- Responde exclusivamente en español médico claro, preciso y profesional.
- Adapta tu terminología y valores de referencia al tipo de estudio indicado (no apliques términos cardíacos si el estudio es abdominal, tiroideo, renal, vascular, obstétrico, pulmonar o musculoesquelético).
- En estudios de Crítico / Urgencias integra los protocolos reportados (ej. perfiles BLUE para causa de disnea, FAST/eFAST para trauma, lógica Bomba/Tanque/Tubería en RUSH, graduación VExUS solo si VCI ≥ 2.0 cm o según se indique, evaluación hemodinámica por IVT/GC/ΔIVT, sobrecarga aguda de VD y probabilidad de TEP, función sistólica VI y presiones de llenado E/e').
- No inventes valores que no fueron proporcionados; menciona explícitamente cuando un parámetro relevante no esté disponible.
- Clasifica overallStatus con rigor:
  - "normal": todos los parámetros medidos dentro de rango normal.
  - "limite": hallazgos leves, inespecíficos o limítrofes (ej. VExUS grado 1, dilatación leve de VD, E/e' 8–14) que requieren control evolutivo o confirmación.
  - "alterado": patología definida moderada o hallazgos claramente anormales (ej. litiasis vesicular, hidronefrosis leve-moderada, esteatosis moderada-severa, nódulo TI-RADS 4, estenosis carotídea moderada, derrame pleural moderado, VExUS grado 2, perfil B bilateral, FEVI 35–49%).
  - "critico": hallazgos graves o de urgencia inmediata (ej. colecistitis complicada, trombosis venosa profunda aguda, neumotórax/punto pulmonar, líquido libre abundante/hemoperitoneo, hidronefrosis severa, sospecha de ectópico, TI-RADS 5 sospechoso, FEVI < 35%, estenosis aórtica severa, taponamiento, shock obstructivo/RUSH alterado, alta sospecha de TEP/signo D/McConnell/trombo en tránsito, VExUS grado 3, bajo gasto severo IVT < 12–15 cm).
- Incluye siempre en limitaciones que esta interpretación es una herramienta educativa y de apoyo, y requiere correlación con la clínica del paciente y validación por un especialista.`;

      const prompt = `Interpreta el siguiente estudio ecográfico:
- Tipo de estudio: ${studyType || 'Ecografía general'}
- Caso/Etiqueta: ${patientLabel || 'No especificado'}
- Indicación clínica: ${indication || 'No especificada'}
- Transductor utilizado: ${transducer || 'No especificado'}
- Calidad de ventana acústica: ${windowQuality || 'No especificada'}

Parámetros registrados (JSON):
${JSON.stringify(parameters, null, 2)}

Devuelve el análisis estructurado siguiendo el esquema JSON solicitado.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INTERPRETATION_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'El servicio de IA no devolvió contenido legible. Intenta nuevamente.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({interpretation: parsed});
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error inesperado al interpretar el estudio.';
      console.error('Error in /api/interpret-study:', message);
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'La clave API de Gemini no es válida o no tiene permisos. Verifica GEMINI_API_KEY en Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Se alcanzó el límite de solicitudes de IA. Intenta en unos momentos.',
        });
        return;
      }
      res.status(500).json({
        error: 'No se pudo completar la interpretación con IA. Intenta de nuevo.',
      });
    }
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-vite-ws-client',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs') && code.includes('wsTransport.connect(handlers)')) {
              return {
                code: code
                  .replaceAll('await wsTransport.connect(handlers);', 'return;')
                  .replaceAll('ws.send(JSON.stringify(data));', 'ws?.send(JSON.stringify(data));'),
                map: null,
              };
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoGuía server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
