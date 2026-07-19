import Anthropic from "@anthropic-ai/sdk";
import 'dotenv/config'; 
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod.mjs";
import {z} from "zod";
import { ConditionalPromptSelector } from "@langchain/core/example_selectors";

const client = new Anthropic();
// ...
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

const runner = client.beta.messages.toolRunner({
  model: "claude-opus-4-8",
  max_tokens: 1024,
  messages: [{ role: "user", content: "What is the weather in San Francisco?" }],
  tools: [getWeatherTool],
  stream: true
});

// When streaming, the runner returns BetaMessageStream
for await (const messageStream of runner) {
  for await (const event of messageStream) {
   console.log("event: ", event.type);
  }
  console.log("message:", await messageStream.finalMessage());
}

console.log(await runner);