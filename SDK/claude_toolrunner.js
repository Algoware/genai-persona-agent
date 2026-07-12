import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import 'dotenv/config'; 
import { fi } from "zod/locales";

const client = new Anthropic();
const MODEL = "claude-sonnet-4-6";
const SYSTEM = `Today's date is ${new Date().toISOString().split("T")[0]}.`;

const getWeatherTool = betaZodTool({
    name: 'getWeather',
    inputSchema: z.object({
        location: z.string().describe('The location to get the weather for'),
        unit: z.enum(["celsius", "fahrenheit"]).default("fahrenheit").describe("Temperature unit"),
    }),
    description: 'Get the current weather for a given location',
    
    run: async (input) => {
        const res = await fetch(`https://wttr.in/${encodeURIComponent(input.location)}?format=j1`);
        const data = await res.json();
        const current = data.current_condition[0];
        return JSON.stringify({
          location: input.location,
          temperature: input.unit === "celsius" ? `${current.temp_C}°C` : `${current.temp_F}°F`,
          condition: current.weatherDesc[0].value,
          humidity: `${current.humidity}%`,
          feels_like: input.unit === "celsius" ? `${current.FeelsLikeC}°C` : `${current.FeelsLikeF}°F`,
        });
      },

    }
);

const runner =  client.beta.messages.toolRunner({
    model: MODEL,
    max_tokens : 1024,
    tools : [getWeatherTool],
    max_iterations: 10,   // bound the loop — required if you ever take over history
    system: SYSTEM,
    messages : [{
        role:'user',
        content:'WHat is the weather in Nagpur, Jammu and Mumbai'
    }],
    stream: true
})


let finalMessage;                       // ← declare BEFORE the loop

let turn = 0;
/*
for await (const message of runner) {
  turn++;
  finalMessage = message;               // ← assign INSIDE the loop, every turn

  // Step 3: read the message. Here we just log what Claude did this turn.
  const textBlocks = message.content.filter(b => b.type === "text");
  const toolCalls  = message.content.filter(b => b.type === "tool_use");
  console.log(`\nParameters \n ${JSON.stringify(runner.params)}`);
 
  console.log(`\n── turn ${turn} · stop_reason=${message.stop_reason} ──`);
  for (const t of textBlocks) console.log("text:", t.text);
  for (const tc of toolCalls) console.log("tool_use:", tc.name, tc.input);

  console.log(`Runner Message \n ${JSON.stringify(runner.message)}`);
  // Step 4: because we did NOT modify runner.messages, the runner will now
  // automatically append this assistant message + run the tools + append their
  // results, then loop again. If there were no tool calls, the loop exits here.
}

// After the loop, the final assistant message is available:
console.log("\n── final ──");
for (const block of finalMessage.content) {
  if (block.type === "text") console.log(block.text);
}*/

for await (const messageStream of runner) {
    for await (const event of messageStream) {
      console.log("event:", event);
    }
    console.log("message:", await messageStream.finalMessage());
  }
  
  console.log(await runner);