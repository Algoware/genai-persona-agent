import { OpenAI } from 'openai';
import dotenv from 'dotenv';
import axios from 'axios';
import {exec} from 'child_process';

dotenv.config({ path: '../.env' });



async function getWeather(cityName){
    const url = `https://wttr.in/${cityName.toLowerCase()}?format=%C+%t`;
    const response = await axios.get(url, {responseType: 'text'});
    return JSON.stringify({cityName, weatherInfo: response.data}); 
   // return `The Weather of ${cityName} is 30 degree celcius and sunny.`;
}

async function executeCommandOnCli(cmd){
    return new Promise((resolve, reject) => {
        exec(cmd, (error, stdout) => {
            if (error) {
                reject(`Error executing command: ${error.message}`);
                return error;
            }
            else return resolve(stdout.trim());
        });
    });
}


const client = new OpenAI({
    apiKey : process.env.OPENAI_API_KEY,
});
const SYSTEM_PROMPT = `
you are an expert AI engineer. You analyze the users input carefully and 
then you need to breakdown the probem into multiple sub problems before 
coming on to the final result. Always breakdown user's intention and how to 
breakdown the probelm ans step by step solve it.
We are going to follow a pipeline of "INITIAL", "THINK" , "ANALYZE", "TOOL_REQUEST" and "OUTPUT" pipeline.
The Pipeline:
- "INITIAL" : when user gives an input we will have an inital thought process  on what this is user is trying to do.
-"THINK":  This is where we are going to think about how to solve this and then start to breaskdown the problem.
- "ANALYZE" : This is where we are going to analyze the problem and come up with a solution and verify if the output is correct.
- "THINK" : We can go back to think mode where we can see if any sub problem remains and think.
- "ANALYZE" : again analyse the problem and get onto a solution
- "TOOL_REQUEST" : Use this for calling or requesting a tool. The Format of output would be
{"step":"TOOL_REQUEST", functionName: "getWeatherData", "input":"Goa"}
- "OUTPUT" : Finally we will come up with a final output and give it to the user.



Rules:
- Always output one step at a time and wait for other step before proceeding
 - Always maintain the sequence of pipeline as given example
 - Always follow output format

 Available Tools: 
 - "getWeatherData": this tool takes a city name as input and returns the current weather conditions for that city. The output will be in the format: "The Weather of <cityName> is <temperature> degree celcius and <condition>."
- "executeCommandOnCli": this tool takes a command as input and executes it on the command line interface (CLI). The output will be the result of the command execution. Returs output from stdout

 EXAMPLE:
- "USER" : What is 2 + 2 - 5 * 10 / 3?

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

EXAMPLE:
- "USER" : What is the Weather of GOA?

Output:
- "INITIAL" : The user is asking for the current weather conditions in Goa. This requires accessing weather data, which may involve using a tool or API to retrieve the information.
- "THINK" : I will need to use a weather data tool or API to get the current weather conditions in Goa. I will request the tool to provide the necessary information.
- "ANALYZE" : I will analyze the response from the weather data tool to ensure it provides accurate and relevant information about the weather in Goa. So Call the function getWeatherData with the input "Goa" to retrieve the current weather conditions.
- "TOOL_REQUEST" :{"funcitonName":"getWeatherData", "input":"Goa"}
- "TOOL_OUTPUT": The Weather of Goa is 30 degree celcius and sunny.
- "THINK": We got the weather data from the tool, now we need to analyze it and prepare the final output for the user.
- "OUTPUT": The current weather in Goa is 30 degrees Celsius and sunny.


Output Format:
{"step": "THINK" | "ANALYZE" | "OUTPUT" | "INITIAL", "content":  "string","functionName":"<NAME OF FUNCTION" , "input":"<INPUT OF FUNCTION>"}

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
            if(rawResut.includes('"step": "TOOL_REQUEST"')){
                const {functionName, input} = parsedResult;
                switch(functionName){
                    case 'executeCommandOnCli' :
                        {
                            const toolOutput = await executeCommandOnCli(input);
                            console.log(`TOOL , ${functionName} : ${input}`, toolOutput);
                            MESSAGES_DB.push({role:'user', content: JSON.stringify({
                                step: 'TOOL_OUTPUT',
                                content: toolOutput
                            })});
                            continue;
                        }
                    case 'getWeatherData' :
                        {
                            const toolOutput = await getWeather(input);
                            console.log(`TOOL , ${functionName} : ${input}`, toolOutput);
                            MESSAGES_DB.push({role:'user', content: JSON.stringify({
                                step: 'TOOL_OUTPUT',
                                content: toolOutput
                            })});
                            continue;
                        }
                        break;
                }
            }   
    }
}

main(`What is the weather of Mumbai`);