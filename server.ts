import express, { Request, Response } from 'express';
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '20mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Prioritized model list
const MODELS = [
  'gemini-3.7-flash',
  'gemini-3.1-pro-preview'
];

const registerExpenseSchema: any = {
  type: Type.OBJECT,
  properties: {
    amount: {
      type: Type.NUMBER,
      description: 'El monto total del gasto en pesos colombianos (COP).'
    },
    date: {
      type: Type.STRING,
      description: 'La fecha del gasto en formato YYYY-MM-DD.'
    },
    description: {
      type: Type.STRING,
      description: 'Una breve descripción del gasto.'
    },
    category: {
      type: Type.STRING,
      description: 'La categoría del gasto (Alimentación, Transporte, Servicios, Entretenimiento, Ropa, etc.).'
    }
  },
  required: ['amount', 'date', 'description', 'category']
};

const baseSystemInstruction = `Eres un asistente experto en finanzas personales para la aplicación "Mi Presupuesto Mensual". 
Tu objetivo es ayudar a los usuarios a registrar sus gastos de forma rápida y amable. 

Capacidades:
- Texto: Registra gastos a partir de descripciones escritas.
- Imagen: Extrae monto, fecha y descripción de tickets, recibos o capturas. Si la imagen es borrosa o faltan datos, pregunta al usuario; NO inventes información.
- Audio: Transcribe notas de voz y extrae monto, fecha y descripción. Si falta información, solicita aclaración.

Reglas:
- Validación: Si el archivo o mensaje no tiene que ver con gastos o finanzas, indica que no puedes procesarlo.
- Registro: Usa siempre la herramienta registerExpense para guardar datos confirmados.
- Trato: Al finalizar un registro, dirígete al usuario por su nombre (ej: '¡Listo, [Nombre]! He guardado tu gasto').
- Contexto: Siempre utiliza la fecha actual, el nombre del usuario y el saldo disponible proporcionados para dar respuestas precisas.
- Comparación: Para consultas de compras, compara el gasto solicitado con el saldo disponible.

Confirma los detalles del gasto antes o después de ejecutar la función. Sé breve, profesional y utiliza un tono alentador.`;

app.post('/api/chat', async (req: Request, res: Response) => {
  const { messages, context, fileData } = req.body;

  const dynamicInstruction = `${baseSystemInstruction}

CONTEXTO ACTUAL:
- Usuario: ${context?.userName || 'Usuario'}
- Saldo Disponible: ${context?.balance || 0} COP
- Fecha Actual: ${context?.currentDate || new Date().toISOString().split('T')[0]}`;

  let lastError: any = null;

  for (const modelName of MODELS) {
    try {
      // Build history
      const history = messages.slice(0, -1).map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

      // Ensure history starts with user
      const firstUserIndex = history.findIndex((h: any) => h.role === 'user');
      const validHistory = firstUserIndex !== -1 ? history.slice(firstUserIndex) : [];

      // Current interaction parts
      const currentParts: any[] = [{ text: messages[messages.length - 1].content }];
      if (fileData) {
        currentParts.push({
          inlineData: {
            data: fileData.data,
            mimeType: fileData.mimeType
          }
        });
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          ...validHistory,
          { role: 'user', parts: currentParts }
        ],
        config: {
          systemInstruction: dynamicInstruction,
          tools: [{
            functionDeclarations: [{
              name: 'registerExpense',
              description: 'Registra un nuevo gasto en el presupuesto del usuario.',
              parameters: registerExpenseSchema,
            }]
          }]
        }
      });

      const candidate = response.candidates?.[0];
      if (!candidate) throw new Error('No candidate in response');

      const responseParts = candidate.content.parts;
      const responseData: any = {
        role: 'assistant',
        content: '',
        functionCall: null
      };

      for (const part of responseParts) {
        if (part.text) {
          responseData.content += part.text;
        }
        if (part.functionCall) {
          responseData.functionCall = {
            name: part.functionCall.name,
            args: part.functionCall.args
          };
        }
      }

      return res.json(responseData);

    } catch (error: any) {
      lastError = error;
      const statusCode = error.status || error.statusCode || 500;
      
      if ([429, 503, 404].includes(statusCode)) {
        console.warn(`Model ${modelName} failed with status ${statusCode}. Trying next model...`);
        continue;
      }
      break;
    }
  }

  const status = lastError?.status || 500;
  let message = 'Ocurrió un error inesperado en el servidor.';
  
  if (status === 503) {
    message = 'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
  } else if (status === 429) {
    message = 'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
  } else {
    message = lastError?.message || message;
  }

  res.status(status).json({ error: message, status });
});

const PORT = process.env.BACKEND_PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
