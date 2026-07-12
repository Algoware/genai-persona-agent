import Anthropic from "@anthropic-ai/sdk";
import 'dotenv/config'; 
const client = new Anthropic({
    apiKey: process.env["ANTHROPIC_API_KEY"] // This is the default and can be omitted
  });
  

  async function init()
{

  const stream = client.messages.stream({
    max_tokens: 300,
    messages: [{ role: 'user', content: "Why is the sky blue?" }],
    model: 'claude-sonnet-4-5'
  });
  
  stream.on('text', (text) => process.stdout.write(text));
  await stream.finalMessage();
}

init();