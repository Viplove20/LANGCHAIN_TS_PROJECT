import { createAgent, tool } from "langchain";
import "dotenv/config";
import z from "zod";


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

const getTimeTool = tool((input) =>{
    return `The current time in ${input.city} is 10:00 AM.`;
},{
    name: "get_time",
    description: "Get the current time in a city. Input should be a city name.",
    schema: z.object({
        city: z.string()
    })
})

const agent = createAgent({
    model: "gpt-5.2",
    tools: [getWetherTool, getTimeTool]
});



const response = await agent.invoke({
    //messages: [{role: "user", content: "What is the temperature in Bangalore?"}]
    messages: [{role: "user", content: "What is the time in Bangalore?"}]
});

console.log(response);