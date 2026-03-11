const TicketResponseSchema = {
    categoria: ["bug", "mejora", "duda", "otro"],
    prioridad: ["baja", "media", "alta"],
    sentimiento: ["frustrado", "neutral", "agradecido"],
    resumen_breve: "string (max 10 palabras)",
    lenguaje_ofensivo: "boolean"
};

const getSystemPrompt = () => {
    return `Eres un Clasificador de Soporte Técnico Senior.
    Tu tarea es analizar el mensaje del usuario y devolver estrictamente un JSON.
    
    ESQUEMA DE RESPUESTA:
    {
      "categoria": "${TicketResponseSchema.categoria.join(' | ')}",
      "prioridad": "${TicketResponseSchema.prioridad.join(' | ')}",
      "sentimiento": "${TicketResponseSchema.sentimiento.join(' | ')}",
      "resumen_breve": "string",
      "lenguaje_ofensivo": boolean
    }
    
    REGLA CRÍTICA: Si el mensaje contiene insultos o lenguaje soez, "lenguaje_ofensivo" debe ser true.`;
};

module.exports = {getSystemPrompt};