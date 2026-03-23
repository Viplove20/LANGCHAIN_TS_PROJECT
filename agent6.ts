import { createAgent, llmToolSelectorMiddleware, modelFallbackMiddleware, summarizationMiddleware, tool } from "langchain";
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
    middleware: [modelFallbackMiddleware("gpt-4o-mini"),
        summarizationMiddleware({
            model: "gpt-4o",
            maxTokensBeforeSummary:8000, // if the conversation exceeds 8000 tokens, then it will summarize the conversation using gpt-4o model.
            messagesToKeep: 20 // after summarization it will keep the last 20 messages in the conversation, this is to keep the context of the conversation, you can adjust this based on your needs.
        }),
        llmToolSelectorMiddleware({ // use this when tools count is more 10+
            model: "gpt-4o-mini", // this is the model that will be used to select the tool.
            maxTools: 2
        })
    ] // if the model fails to respond within the timeout or any other error occurs, then it will fallback to gpt-4o-mini model, this is just an example of how we can use middleware to handle errors and fallback to another model, you can write your own logic to handle errors and fallback to another model based on the error type.
    
})

const response = await agent.invoke({
    messages:[{
    role: "user", 
    content: "What is the current weather in Bangalore and search for latest news on AI and send an email to John with the subject 'Meeting Schedule'?"
}] 
})
console.log(response);