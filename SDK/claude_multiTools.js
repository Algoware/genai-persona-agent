import Anthropic from "@anthropic-ai/sdk";
import 'dotenv/config'; 

const MODEL = "claude-sonnet-4-6";
const SYSTEM = `Today's date is ${new Date().toISOString().split("T")[0]}.`;


const client = new Anthropic();
const tools = [
    {
        name: 'createCalendarEvent',
        description: 
        'Create a calendar event with attendies and optional recurrence',
        input_schema:{
            type: 'object',
            properties:{
                title : {type: 'string', 
                    description: 'The title of the event'},
                start : {type: 'string',
                     description: 'The start time of the event in ISO 8601 format'},
                end : {type: 'string', 
                    description: 'The end time of the event in ISO 8601 format'},
                    attendees : 
                    {
                        type: 'array', 
                        items: {type: 'string', format:'email'}, 
                        description: 'The email addresses of the attendies'
                    },
                recurrences: {
                    type: 'object',
                    properties:{
                    frequency : {
                            type: 'string',
                            enum: ['daily', 'weekly', 'monthly'], 
                            description: 'The frequency of the recurrence'
                        },
                    count: {
                            type: 'integer', 
                            description: 'The number of occurrences of the recurrence'
                        },
                    } 
                }
            
            },
            required : ['title', 'start', 'end']
         }
    },
    {
        name: 'listCalendarEvents',
        description: 'List all calendar events on a given date',
        input_schema:{
            type: 'object',
            properties:{
                date : {type: 'string', 
                    description: 'The date to list events for in ISO 8601 format'},    
            },
            required : ['date']
         }
    }
]


function runTool(name, input) {
    if (name === "createCalendarEvent") {
      const attendees = input.attendees;
      console.log(`Creating event with attendees: ${attendees}`);
      if (attendees && attendees.length > 10) {
        throw new Error("Too many attendees (max 10)");
      }
      return { event_id: "evt_123", status: "created", title: input.title };
    }
    if (name === "listCalendarEvents") {
      return { events: [{ title: "Existing meeting", start: "14:00", end: "15:00" }] };
    }
    throw new Error(`Unknown tool: ${name}`);
  }
  
  const emails = Array.from({ length: 15 }, (_, i) => `user${i}@example.com`);

  const message = [
    {
      role: "user",
      content: `Schedule an all-hands with everyone: ${emails.join(", ")} for monday 10am`,
    },
  ];


  let response = await client.messages.create(
    {
        model: 'claude-sonnet-5',
        max_tokens : 1024,
       system: `Today's date is ${new Date().toISOString().split("T")[0]}.`,
        messages: message,
        tools: tools,
    }
  )

while(response.stop_reason === 'tool_use'){
   // console.log(`ASSISSTANT PUSH: ${JSON.stringify(response.content)}`)
    message.push({ role: "assistant", content: response.content });

    const toolResult = [];
    for(const block  of response.content)
    {
        let result;
        let isError = false;
        if(block.type === 'tool_use'){
            try {
                result = runTool(block.name, block.input);
              } catch (err) {
                result = { error: err.message };
                isError = true;
              }
            toolResult.push({
                type: 'tool_result', 
                tool_use_id: block.id, 
                content: JSON.stringify(result),
                is_error: true
            });
        }
    }
    //console.log(`USER PUSH: ${JSON.stringify(toolResult)}`)
    message.push({role:'user', content: toolResult});
    response = await client.messages.create({
        model: "claude-opus-4-8",
        max_tokens: 1024,
        tools,
        messages: message,
      });
   //console.log(`Message Now : ${JSON.stringify(message)}`);
}
for(const block of response.content){
    if(block.type === 'text'){
        console.log(`Claude: ${block.text}`);
    }
}