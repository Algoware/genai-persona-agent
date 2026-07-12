import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod.mjs";
import {z} from "zod";
import 'dotenv/config'; 


const anthropic = new Anthropic();

const weatherTool = betaZodTool({
        name: 'getWeather',
        inputSchema : z.object({
            location: z.string().describe('The location to get the weather for'),
             }),
        description: 'Get the current weather for a given location',
        run: (input)=> {
            return `The weather in ${input.location} is sunny and 75degrees.`;
            }
        });
async function init(){
const finalMessage = await anthropic.beta.messages.toolRunner({
        model : 'claude-sonnet-5',
        max_tokens : 500,
        tools : [weatherTool],
        messages:[{role: 'user', content: "What is the weather in New York City?"}]
}); 

console.log(finalMessage);
}

init();
