import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod.mjs";
import {z} from "zod";
import 'dotenv/config'; 
import { required } from "zod/mini";


const client = new Anthropic();
const tools =  [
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
                attendies : 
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

        }
    ];
function getWeather(input) {
    // In real life you'd call a weather API here
    return `The weather in ${input.location} is sunny and 75 degrees.`;
  }
  function runTools(name, input) {
    switch(name){
        case 'getWeather':
            return getWeather(input);
        case 'createCalendarEvent':
            return {event_id: "evt_123", status: "created", title: input.title};
        default:
            return`Unknown tool: ${name}`;
    }

  }
  const message = [
    {
        role: `user`,
        content : 'Schedule a weekly team standup every Monday at 9am for the next 4 weeks. Invite the whole team: alice@example.com, bob@example.com, carol@example.com.'
    }
  ];

async function init(){
let response = await client.messages.create({
    model:'claude-opus-4-8',
    max_tokens: 1024,
    tools,
    tool_choice:{type:`auto`,disable_parallel_tool_use:true},
    messages: message
    });

    while (response.stop_reason === 'tool_use')
    {
        const toolResponse = response.content.find(block => block.type === 'tool_use');
        const result = runTools(toolResponse.name, toolResponse.input);
        message.push({role: 'assistant', content: response.content});
        message.push({role: 'user', content: [{
                            type: 'tool_result',
                            tool_use_id: toolResponse.id,
                            content: JSON.stringify(result)
        }]});

        response = await client.messages.create({
            model:'claude-opus-4-8',
            max_tokens: 1024,
            tools,
            tool_choice:{type:`auto`,disable_parallel_tool_use:true},
            messages: message
            });

    }
    for(const block of response.content){
        if(block.type === 'text'){
            console.log(`Claude: ${block.text}`);
        }
    }

}


init();