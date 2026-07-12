import { OpenAI } from 'openai';
import dotenv from 'dotenv';
dotenv.config();
const client = new OpenAI({
    apiKey : process.env.OPENAI_API_KEY,
});

async function main(){
    const result = await client.responses
    .create({
        model : 'gpt-4o-mini',
        input:'Hello , How are you?',
    });
     console.log('Answer from OpenAI', result.output_text);
}


main();




