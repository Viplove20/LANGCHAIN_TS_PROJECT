import { createAgent, createMiddleware, initChatModel, tool } from "langchain";
import {MemorySaver} from "@langchain/langgraph";
import z from "zod";
import "dotenv/config";
import { threadId } from "worker_threads";


// System Prompt:
const systemPrompt = `You are a helpful assistant that provides weather information to users. You always reply in a funny and humorous way.
You have access to two tools: get_user_location and get_weather.
The get_user_location tool takes no input and returns the user's location based on their user ID. 
The get_weather tool takes a city name as input and returns the current temperature in that city. 
When a user asks for the current weather, you should first use the get_user_location tool to get the user's location and then use the get_weather tool to get the weather information for that location. 
Always provide accurate and concise information to the user.`

//Run time configuration:
const config = {
    configurable: {thread_Id: "1"}, // as long as the thread id is same, the conversations will be saved in memory saver.
    context: {user_id: "1"} // write actual logic to get the user id -> api call or db query etc
}


// creating a custom response format using zod schema
const responseFormat = z.object({
    humour_response : z.string(),
    weather_response : z.string()
})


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

// customizing the model based on temperature -> lenght of the response,timeout -> how long the model will take to respond and max_tokens -> maximum tokens in the response.
const model = await initChatModel("gpt-5.2", {
    temperature: 0.5, timeout: 10000, max_tokens: 500
})

const basicModel= await initChatModel("gpt-4o-mini", {
    temperature: 0.5, timeout: 10000, max_tokens: 500
})

// creating middleware for dynamic model selection based on the message count in the conversation, if the message count is greater than 5, then use gpt-5.2 else use gpt-4.
const dynamicModelSelection =  createMiddleware({
    name: "dynamic_model_selection",
    wrapModelCall: (request, handler) =>{
        const messageCount = request.messages.length;
        return handler({
            ...request,
            model: messageCount > 5 ? model : basicModel // if the message count is greater than 5, then use gpt-5.2 else use gpt-4, this is just an example of how we can dynamically select the model based on the request, you can write your own logic to select the model based on the request.
        })
    }
});


// adding Memory to the agent -> we can use memory to store the previous conversations and use it in the future conversations.
const memorySaver = new MemorySaver();

// creating agent with 2 tools
const agent = createAgent({
    model: model,
    tools: [getUserLocation, getWetherTool],
    systemPrompt: systemPrompt,
    checkpointer: memorySaver, // key has to be checkpointer and value has to be an instance of MemorySaver class, this will enable the memory for the agent and it will store the conversations in the memorySaver instance.
    middleware: [dynamicModelSelection] as const // we can also add middleware to the agent to modify the request and response of the agent, this is optional.     
})

// invoking the agent
const response = await agent.invoke({
    messages: [{role: "user" , content: "What is the current weather?"}] // we have not provided the city name in the user query, instead we will get the city name from the getUserLocation tool based on the user id and then pass it to the getWeatherTool to get the weather information. This is how we can use multiple tools together to get the desired output.
}, config) // config with thread_ID =1 -> Conversations of this agent will be saved in memory saver.

// consoling the response
console.log(response);