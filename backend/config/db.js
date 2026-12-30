import mongoose from "mongoose";

export const connectDB = async ()=>{
    await mongoose.connect("mongodb+srv://mercedecybetty_db_user:AX00XXgg8co9r321@bkly.ybmkxu8.mongodb.net/buukkly")
    .then(()=>{
        console.log("DB COnnected");
    })
}