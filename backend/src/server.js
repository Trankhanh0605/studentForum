require("dotenv").config();
const express = require('express')
const cors=require('cors')
const app=express()
const PORT=3001


app.use(cors())
app.use(express.json())

app.get("/",(req,res)=>{
  res.send("Hello, Express!");
})

app.listen(PORT,()=>{
  console.log(`Server is running on port ${PORT}`);
})