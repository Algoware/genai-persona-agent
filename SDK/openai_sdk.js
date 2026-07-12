import OpenAI from "openai";
import 'dotenv/config';
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";

const riskSchema = z.object({
    title : z.string().describe("Title of the risk"),
    tags : z.array(z.string()).describe("Tags associated with the risk"),
    score  : z.number().min(1).max(100).describe("Risk score between 1 and 100"),
});

const outputSchema = z.object({
    risks : z.array(riskSchema).describe("List of identified risks"),
})
 
const client = new OpenAI();


async function init() {
    const result = await client.responses.parse({
        model: "gpt-4o-mini",
        text : {format : zodTextFormat(outputSchema,'risks')},
        input: `Extract the Risks from the following document
        
        Document: 

        "The project involves the development of a new software application.
         There are several risks associated with this project.
          First, there is a risk of delays due to unforeseen technical challenges.
           Second, budget overruns may occur if additional
            resources are required. Third, there is a risk of
             data breaches during the development process. Lastly,
              the lack of user adoption after deployment could impact the project's
               success."
    
        `,
    });
     
    console.log("Result: ",result.output_parsed);
} 
 
init()