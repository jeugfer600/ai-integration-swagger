const express = require('express');
const { OpenAI } = require('openai');
require('dotenv').config();
const { getSystemPrompt } = require('./models/model');
const swaggerUi = require('swagger-ui-express');
const swaggerAutogen = require('swagger-autogen')();
const fs = require('fs');

const app = express();
app.use(express.json());

const PORT = 3000;
const outputFile = './swagger-output.json';
const endpointsFiles = ['./server.js']; // El script se lee a sí mismo

// 1. CONFIGURACIÓN DE LA DOCUMENTACIÓN
const doc = {
    info: {
        title: 'IA Ticket Classifier API',
        description: 'API para clasificar tickets de soporte técnico usando LLMs (Groq/Llama)'
    },
    host: `localhost:${PORT}`,
    schemes: ['http'],
    definitions: {
        TicketRequest: {
            message: "No puedo iniciar sesión en la plataforma"
        },
        TicketResponse: {
            status: "success",
            data: {
                categoria: "bug",
                prioridad: "alta",
                sentimiento: "frustrado",
                resumen_breve: "Error de login",
                lenguaje_ofensivo: false
            }
        }
    }
};

const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});

// 2. ENDPOINTS
app.post('/api/tickets/classify', async (req, res) => {
    // #swagger.summary = 'Clasifica un ticket de soporte'
    // #swagger.description = 'Envía un mensaje para que la IA determine categoría, prioridad y sentimiento.'
    /* #swagger.parameters['obj'] = {
            in: 'body',
            description: 'Mensaje del ticket',
            schema: { $ref: '#/definitions/TicketRequest' }
    } */
    
    const { message } = req.body;

    if (!message) {
        return res.status(400).json({ error: "El campo 'message' es obligatorio" });
    }

    try {
        const completion = await client.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                { role: "system", content: getSystemPrompt() },
                { role: "user", content: message }
            ],
            response_format: { type: "json_object" },
            temperature: 0.2
        });

        const aiResponse = JSON.parse(completion.choices[0].message.content);

        if (aiResponse.lenguaje_ofensivo) {
            /* #swagger.responses[403] = { 
                description: 'Contenido bloqueado por lenguaje ofensivo' 
            } */
            return res.status(403).json({
                error: "Contenido bloqueado",
                message: "El mensaje contiene lenguaje no permitido."
            });
        }

        /* #swagger.responses[200] = { 
            schema: { $ref: '#/definitions/TicketResponse' },
            description: 'Clasificación exitosa' 
        } */
        res.json({
            status: "success",
            data: aiResponse
        });

    } catch (error) {
        console.error("Error en la clasificación:", error);
        res.status(500).json({ error: "Error interno procesando la solicitud con IA" });
    }
});

// 3. INICIALIZACIÓN AUTOMÁTICA DE SWAGGER Y ARRANQUE DEL SERVIDOR
const startServer = async () => {
    console.log("⏳ Generando documentación Swagger...");
    
    // Generamos el archivo .json antes de configurar el middleware de Swagger
    await swaggerAutogen(outputFile, endpointsFiles, doc);
    
    // Una vez generado, lo importamos dinámicamente
    const swaggerFile = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
    
    // Configuramos la ruta de la documentación
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));

    app.listen(PORT, () => {
        console.log(`✅ Servidor de IA corriendo en http://localhost:${PORT}`);
        console.log(`📖 Documentación Swagger disponible en http://localhost:${PORT}/api-docs`);
    });
};

// Arrancamos el proceso
startServer();