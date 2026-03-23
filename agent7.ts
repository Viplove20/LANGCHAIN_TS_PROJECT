import { createAgent, llmToolSelectorMiddleware, modelFallbackMiddleware, piiMiddleware, piiRedactionMiddleware, summarizationMiddleware, tool } from "langchain";
import z from "zod";
import "dotenv/config";

const searchTool = tool((input)=>{
    return `This is the search result for the query: ${input.query} : five articles FOUND`
},
{
    name: "search",
    description: "Search the internet for  information",
    schema: z.object({
        query: z.string()
    })
})

const emailTool = tool((input)=>{
    return `Email sent to ${input.recipient} with subject: ${input.subject}`
},
{
    name: "emailTool",
    description: "Send an email to the user",
    schema: z.object({
        recipient: z.string(),
        subject: z.string()
    })
})

const getWetherTool = tool((input) =>{
    return `The current temperature in ${input.city} is 30 degrees Celsius.`;
},
    {
        name: "get_weather",
        description: "Get the current weather in a city. Input should be a city name.",
        schema: z.object({
            city: z.string()
        })
    }
);

const agent = createAgent({
    model: "gpt-5.2",
    tools: [searchTool, emailTool, getWetherTool],
    middleware: [
        piiMiddleware("credit_card", {strategy: "redact"}) // this middleware will mask the credit card information in the user query and response, you can use this middleware to protect sensitive information in the conversation, you can also write your own custom middleware to handle sensitive information based on your requirements.
       
        
        ] 
})
 piiRedactionMiddleware({ // depricated
            rules: {
                phone: /\b(\+?\d{1,3}[-.\s]?)?\d{10}\b/g
            }
        })
const response = await agent.invoke({
    messages:[{
    role: "user", 
    content: "My credit card is 2222-3333-4444-5555 and phone number is 1234567891. suggest me some good offers."
}] 
})
console.log(response);