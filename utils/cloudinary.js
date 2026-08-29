import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (filePath) => {
    try {
        if (!filePath) {
            return null;
        }

        console.log("Uploading:", filePath);

        const response = await cloudinary.uploader.upload(filePath, {
            resource_type: "auto"
        });

        console.log("Cloudinary SUCCESS:", response.secure_url);

        // Delete only after successful upload
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        return response.secure_url;

    } catch (error) {
        console.error("Cloudinary ERROR:", error);

        // DON'T delete the file here
        return null;
    }
};

export { uploadOnCloudinary };