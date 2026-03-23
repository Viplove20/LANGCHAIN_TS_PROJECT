import { createAgent, tool } from "langchain";
import z from "zod";
import "dotenv/config";


// System Prompt:
const systemPrompt = `You are a helpful assistant that provides weather information to users. \
You have access to two tools: get_user_location and get_weather.
The get_user_location tool takes no input and returns the user's location based on their user ID. 
The get_weather tool takes a city name as input and returns the current temperature in that city. 
When a user asks for the current weather, you should first use the get_user_location tool to get the user's location and then use the get_weather tool to get the weather information for that location. 
Always provide accurate and concise information to the user.`

//Run time configuration:
const config = {
    context: {user_id: "1"} // write actual logic to get the user id -> api call or db query etc
}


//tool 1:
const getUserLocation= tool((_, config) =>{
    const user_id=  config.context.user_id;
    // write actual logic to get the user location based on the user id -> api call or db query etc
    return user_id==="1" ? "Bangalore" : "Hyderabad";
},
{
    name: "get_user_location",
    description: "Get the use information based on the userID.",
    schema: z.object({})
})

// Tool:2 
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



// creating agent with 2 tools
const agent = createAgent({
    model: "gpt-5.2",
    tools: [getUserLocation, getWetherTool],
    systemPrompt: systemPrompt
})

// invoking the agent
const response = await agent.invoke({
    messages: [{role: "user" , content: "What is the current weather?"}] // we have not provided the city name in the user query, instead we will get the city name from the getUserLocation tool based on the user id and then pass it to the getWeatherTool to get the weather information. This is how we can use multiple tools together to get the desired output.
}, config)

// consoling the response
console.log(response);