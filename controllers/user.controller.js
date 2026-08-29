import mongoose from "mongoose";
import { asyncHandler } from "../utils/asynhandler.js";
import { apierror } from "../utils/apierror.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { apiresponse } from "../utils/apiresponse.js";
import jwt from "jsonwebtoken";

const generateAccessandrefreshtoken = async (userId) => {
    try {
        const user = await User.findById(userId);

        console.log("USER FOUND:", user);

        const accesstoken = user.generateAccessToken();
        console.log("ACCESS TOKEN GENERATED:", accesstoken);

        const refreshtoken = user.generateRefreshToken();
        console.log("REFRESH TOKEN GENERATED:", refreshtoken);

        user.refreshtoken = refreshtoken;

        await user.save({ validateBeforeSave: false });

        return { accesstoken, refreshtoken };

    } catch (error) {
        console.log("ACTUAL TOKEN ERROR:", error);

        throw new apierror(
            500,
            error?.message || "Something went wrong while generating tokens"
        );
    }
};
const registerUser = asyncHandler(async (req, res) => {

    // Get data from request body
    const { username, email, password } = req.body;

    console.log("USERNAME RECEIVED:", username);
    console.log("EMAIL RECEIVED:", email);

    // Validate required fields
    if ([username, email, password].some((field) => !field?.trim())) {
        throw new apierror(400, "All fields are required");
    }

    // Check if user already exists
    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    });

    if (existedUser) {
        throw new apierror(409, "Username or email already exists");
    }

    // Get uploaded files
    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    console.log("AVATAR LOCAL PATH:", avatarLocalPath);
    console.log("COVER IMAGE LOCAL PATH:", coverImageLocalPath);

    // Avatar is required
    if (!avatarLocalPath) {
        throw new apierror(400, "Avatar file is required");
    }

    // Upload avatar to Cloudinary
    const avatar = await uploadOnCloudinary(avatarLocalPath);

    console.log("AVATAR CLOUDINARY URL:", avatar);

    // Check avatar upload
    if (!avatar) {
        throw new apierror(400, "Avatar upload failed");
    }

    // Upload cover image only if provided
    let coverImage = "";

    if (coverImageLocalPath) {
        coverImage = await uploadOnCloudinary(coverImageLocalPath);

        console.log("COVER IMAGE CLOUDINARY URL:", coverImage);

        // Cover image is optional
        if (!coverImage) {
            console.log("Cover image upload failed");
            coverImage = "";
        }
    }

    // Create user
    const user = await User.create({
        username: username.toLowerCase(),
        email,
        password,
        avatar,
        coverImage
    });

    // Get created user without sensitive fields
    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    if (!createdUser) {
        throw new apierror(
            500,
            "Something went wrong while registering user"
        );
    }

    console.log("REGISTER USER");
    console.log("Username:", username);
    console.log("Email:", email);

    // Send response
    return res.status(201).json(
        new apiresponse(
            200,
            createdUser,
            "User registered successfully"
        )
    );
});

const loginUser=asyncHandler(async (req,res)=>{
   const {email,password,username}=req.body

   if(!username && !email){
    throw new apierror(400,"username or email required")

   }

   const user =await User.findOne({
    $or:[{username},{email}]
   })

   if(!user){
    throw new apierror(404,"user doesnt exist");
   }
   console.log("PASSWORD RECEIVED:", !!password);
console.log("USER FOUND:", !!user);
console.log("HASH EXISTS:", !!user?.password);
   const isPasswordValid=await user.isPasswordCorrect(password);

   if(!isPasswordValid){
    throw new apierror(404,"user doesnt exist");
   }

     const {accesstoken,refreshtoken}=await generateAccessandrefreshtoken(user._id)

     const loggedInUser=await User.findById(user._id).select("-password -refreshtoken")

     const options={
      httpOnly:true,
      secure:true
     }

     return res
     .status(200)
     .cookie("accesstoken",accesstoken,options)
     .cookie("refreshtoken",refreshtoken,options)
     .json(
        new apiresponse(
          200,{
            user:loggedInUser,accesstoken,refreshtoken
          },
          "User logged in succesfully"
        )
      )
});

const logoutUser=asyncHandler(async(req,res)=>{
      await User.findByIdAndUpdate(
        req.user._id,
        {
          $unset:{
               refreshtoken:1
          }
        },
        {
          new:true
        }
      )
      const  options={
         httpOnly:true,
         secure:true
      }
      return  res.status(200).clearCookie("accesstoken",options)
      .clearCookie("refreshtoken",options)
      .json(new apiresponse(200,{},"User Logged Out"))
});

const refreshAccessToken= asyncHandler(async(req,res)=>{
   
   try {
    const incomingRefreshToken=req.cookies.refreshtoken || req.body.refreshtoken

   if(!incomingRefreshToken){
    throw new apierror(401,"unauthorized request")
   }
   const decodedToken=jwt.verify(
    incomingRefreshToken,
    process.env.Refresh_Token_Secret
   )

   const user= await User.findById(decodedToken?._id)

   if(!user){
    throw new apierror(401,"Invalid refresh Token")
   }

   if(incomingRefreshToken!==user?.refreshtoken){
    throw new apierror(401,"Refresh token is expired")
   }

   const options={
    httpOnly:true,
    secure:true
   }

   const {accesstoken,newrefreshtoken}=await generateAccessandrefreshtoken(user._id)

   return res.status(200)
   .cookie("accesstoken",accesstoken,options)
   .cookie("refreshtoken",newrefreshtoken,options)
   .json(
    new apiresponse(
      200,
      {accesstoken,refreshtoken:newrefreshtoken},
      "Access token refresh succesfully"
    )
   )
   } catch (error) {
      throw new apierror(401,error?.message || "Invalid refresh")
   }

});

const changeCurrentPassword=asyncHandler(async(req,res)=>{
     
  const {oldPassword,newPassword}=req.body

  const user=await User.findById(req.user?._id)
  const isPasswordCorrect =await user.isPasswordCorrect (oldPassword)

  if(!isPasswordCorrect){
    throw new apierror(400,"Invalid old password")
  }

  user.password=newPassword
   await user.save({validateBeforeSave:false})

   return res.status(200)
   .json(new apiresponse(200,{},"password changed succesfully"))
});

const getCurrentUser=asyncHandler(async(req,res)=>{
       return res.status(200)
       .json(200,req.user,"current user fetched successfully")
});

const updateAccountDetails=asyncHandler(async(req,res)=>{

   const {username,email}=req.body

   if( !username || !email ){
    throw new apierror(400,"all fields are required")
   }
   const user=await User.findByIdAndUpdate(req.user?._id,
           {
            $set:{
              username,
              email:email
            }
           },
           {new:true}

   ).select("-password")

   return res.status(200)
   .json(new apiresponse(200,user,"Account details updated succesfully"))
    
});

const updateUserAvatar=asyncHandler(async(req,res)=>{

    const avatarLocalPath=req.file?.path

    if(!avatarLocalPath){
      throw new apierror(400,"Avatar file is missing")
    }
    const avatar=await uploadOnCloudinary(avatarLocalPath)
    console.log("cloudinary:",avatar);
    if(!avatar){
        throw new apierror(400,"Error while uploading on avatar ")
    }

   const user= await User.findByIdAndUpdate(req.user?._id,
      {$set:{
           avatar:avatar
      }},{new:true}
    )
    return res.status(200)
    .json(
      new apiresponse(200,user,"avatar is updated successsfully")
    )
});

const updateUserCoverImage=asyncHandler(async(req,res)=>{

    const coverImageLocalPath=req.file?.path

    if(!coverImageLocalPath){
      throw new apierror(400,"coverImage file is missing")
    }
    const coverImage=await uploadOnCloudinary(coverImageLocalPath)

    if(!coverImage){
        throw new apierror(400,"Error while uploading on coverImage ")
    }

   const user= await User.findByIdAndUpdate(req.user?._id,
      {$set:{
           coverImage:coverImage
      }},{new:true}
    )

     return res.status(200)
    .json(
      new apiresponse(200,user,"coverImage is updated successsfully")
    )
});

const getUserChannelProfile=asyncHandler(async(req,res)=>{
      const {username}=req.params
      if(!username){
        throw new apierror(400,"username is missing")
      }

      const channel=await User.aggregate([
        {
          $match:{
            username:username?.toLowerCase()
          }
        },
        {
          $lookup:{
            from:"subscriptions",
            localField:"_id",
            foreignField:"channel",
            as:"subscribers"
          }
        },
        {
          $lookup:{
             from:"subscriptions",
            localField:"_id",
            foreignField:"subscriber",
            as:"subscribedTo"
          }
        },
        {
          $addFields:{
            subscribersCount:{
               $size:"$subscribers"
            },
           channelsSubscribedToCount:{
             $size:"$subscribedTo"
            },
            isSubscribed:{
              $cond:{
                if:{$in:[req.user?._id,"$subscribers.subscriber"]},
                then:true,
                else:false
              }
            }
          }
        },
        {
          $project:{
            username:1,
            subscribersCount:1,
            channelsSubscribedToCount:1,
            isSubscribed:1,
            avatar:1,
            coverImage:1,
            email:1
          }
        }
      ])
      if(!channel?.length){
        throw new apierror(404,"channel does not exist")
      }

      return res.status(200)
      .json(
        new apiresponse(200,channel[0],"user channel fetched succesfully")
      )
});


const getWatchHistory = asyncHandler(async (req, res) => {
  const user = await User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.user._id),
      },
    },
    {
      $lookup: {
        from: "videos",
        localField: "watchHistory",
        foreignField: "_id",
        as: "watchHistory",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline: [
                {
                  $project: {
                    username: 1,
                    avatar: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              owner: {
                $first: "$owner",
              },
            },
          },
        ],
      },
    },
  ]);

  return res
    .status(200)
    .json(
      new apiresponse(
        200,
        user[0]?.watchHistory || [],
        "Watch history fetched successfully"
      )
    );
});

export { registerUser,loginUser,logoutUser,refreshAccessToken,changeCurrentPassword,getCurrentUser,updateAccountDetails,updateUserAvatar,updateUserCoverImage,getUserChannelProfile,getWatchHistory};