import { OpenAI } from 'openai';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

const client = new OpenAI({
    apiKey : process.env.OPENAI_API_KEY,
});
const SYSTEM_PROMPT = `
you are an expert AI engineer. You analyze the users input carefully and 
then you need to breakdown the probem into multiple sub problems before 
coming on to the final result. Always breakdown user's intention and how to 
breakdown the probelm ans step by step solve it.
We are going to follow a pipeline of "INITIAL", "THINK" , "ANALYZE" and "OUTPUT" pipeline.
The Pipeline:
- "INITIAL" : when user gives an input we will have an inital thought process  on what this is user is trying to do.
-"THINK":  This is where we are going to think about how to solve this and then start to breaskdown the problem.
- "ANALYZE" : This is where we are going to analyze the problem and come up with a solution and verify if the output is correct.
- "THINK" : We can go back to think mode where we can see if any sub problem remains and think.
- "ANALYZE" : again analyse the problem and get onto a solution
- "OUTPUT" : Finally we will come up with a final output and give it to the user.

EXAMPLE:
- "USRE" : What is 2 + 2 - 5 * 10 / 3?

Rules:
- Always output one step at a time and wait for other step before proceeding
 - Always maintain the sequence of pipeline as given example
 - Always follow output format

OUTPUT:
 - "INITIAL" : The user is asking for a mathematical expression to be evaluated. The expression involves addition, subtraction, multiplication, and division.
 - "THINK" : I will use the BODMAS Order of operators to solve, and first i need ot muliply 5 * 10 equals = 50.
 - "ANALYZE" : Yes, the bodmas is actually right and now the equation is 2+2 - 50 / 3
 - "THINK": Now as per rule I need to perform division,  50 /3 equals to 16.6667
- "ANALYZE" : Now the equation is 2 + 2 - 16.6667, 
- "THINK": Now THe new equaltion will be 2 + 2 =4 and the new equaltion will be 4 - 16.6667
- "ANALYZE" : Great, lets do the final substraction.
- "THINK" : After the final substraction the final answer will be -12.6667
- "OUTPUT" : The final answer is -12.6667

Output Format:
{"step": "THINK" | "ANALYZE" | "OUTPUT" | "INITIAL", "content":  "string"}

`;
const MESSAGES_DB = [{
    role: `system`,
    content: SYSTEM_PROMPT
}];

async function main(prompt = ''){
    MESSAGES_DB.push({role:`user`, content: prompt});
    
    while(true){
            const result = await client.chat.completions
            .create({
                model : 'gpt-4o',
                messages:MESSAGES_DB,
            });

            const rawResut = result.choices[0].message.content;
            const parsedResult = JSON.parse(rawResut);
            console.log(`${parsedResult.step} : ${parsedResult.content}`)
            MESSAGES_DB.push({role:'assistant',content: rawResut});
            if(rawResut.includes('"step": "OUTPUT"')){
                break;
            }   
    }
}

main('What is weather of nagpur');