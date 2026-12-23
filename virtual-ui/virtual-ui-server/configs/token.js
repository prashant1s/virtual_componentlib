import jwt from "jsonwebtoken"
import { env } from "./env.js"
export const genToken= async(userId)=>{
try {
   let token= jwt.sign({userId} , env.jwtSecret , {expiresIn:"7d"})
   return token
} catch (error) {
    console.error("Token generation error", error)
    throw error
}


}
