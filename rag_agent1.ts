import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { OpenAIEmbeddings, tools } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import "dotenv/config";
import { createAgent, dynamicSystemPromptMiddleware } from "langchain";


// pdfs paths:
const pdfPaths = [
    "rag-resources/nke-10k-2023.pdf",
    "rag-resources/Nike-Inc-2025_10K.pdf",
    "rag-resources/nike-growth-story.pdf"
]

//loading all the pdfs
const allDocs= [];
for(const pdfPath of pdfPaths){
    // loading pdf file
    const loader = new PDFLoader(pdfPath);
    const docs = await loader.load(); // this is the document object, we used  load() to load the pdf content using PDFLoader class object.
    allDocs.push(...docs); // this will load the pdf content and push it to the allDocs array, we are using spread operator to push the content of the array instead of pushing the array itself, this is because load() method returns an array of document objects and we want to push each document object to the allDocs array.
}

//chunks:
const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000, // this is the size of the chunk, it will split the document into chunks of 1000 characters.
    chunkOverlap: 200 // this is the overlap between the chunks, it will overlap 200 characters between the chunks, this is to maintain the context of the document.
})

const splits= await textSplitter.splitDocuments(allDocs);

//embeddings:
const embeddings = new OpenAIEmbeddings(
    {
        model: "text-embedding-3-large", // this is the embedding model from OpenAI.
    }
);

//VectorDB store
const vectorStore = new MemoryVectorStore(embeddings);
await vectorStore.addDocuments(splits); // this will add the splitted documents to the vector store after creating the embeddings for each chunk using the OpenAIEmbeddings class object.

//searches the content and responds with only few related chunks based on the query:
const response = await vectorStore.similaritySearch("When was Nike incorporated?", 2) // this will search for the similar chunks in the vector store based on the query and return the top 2 similar chunks, you can adjust this based on your needs.


//custom syatem promp based on the retrieved content from the vector store:
const ragMiddleware= dynamicSystemPromptMiddleware(async (state)=>{
    const userMessage = state.messages[0].content;
    const query = typeof userMessage === "string" ? userMessage : "";
    const retrievedDocs = await vectorStore.maxMarginalRelevanceSearch(query, {
        k: 3,
        fetchK: 20,
    }); // this will search for the similar chunks in the vector store based on the user query and return the top 2 similar chunks, you can adjust this based on your needs.
    const docsContent = retrievedDocs.map((doc) => doc.pageContent).join("\n\n"); // this will extract the page content from the retrieved document object and join them with a new line, you can adjust this based on your needs.
    return `You are a helpful assistant. Use the following context from the document to answer user's query:\n\n ${docsContent}`;
});

// creating agent with RAG middleware
const agent = createAgent({
    model : "gpt-5.2",
    tools: [], // tools not required in 2 step RAG
    middleware: [ragMiddleware] // this middleware will modify the system prompt of the agent dynamically based on the user query and retrieved document content, this is the key part of RAG where we are providing the retrieved document content as context to the agent to generate the response based on that context.
})

//invoking the agent with user query:
const agentResponse = await agent.invoke({
    messages: [{role: "user", content: "In May 2023, how many shares the company has purchased? Also, from which town Nike has grown into footwear business?"}]
});

console.log(agentResponse);