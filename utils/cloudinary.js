import {v2 as cloudeinary} from "cloudinary";
import fs from "fs";

cloudeinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (filePath) => {
    try{
     if(!filePath) throw new Error("File path is required for upload");
     const response = await cloudeinary.uploader.upload(filePath, {
        resource_type: "auto",
     });
    
     return response.secure_url;
    }catch(error){
         if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        console.error("Error uploading to Cloudinary:", error);

        throw error;
    }
}

export  {uploadOnCloudinary};