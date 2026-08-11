import mongoose from "mongoose";
import mongooseAggregatePalginate from "mongoose-aggregate-paginate-v2";
const videoschema=new mongoose.Schema({

      videoFile:{
        type:String,
        required:true
      },
      thambnail:{
        type:String,
        required:true
      },
      title:{
        type:String,
        required:true
      },
      description:{
        type:String,
        required:true
      },
      duration:{
        type:String,
        required:true
      },
      views:{
        type:Number,
        default:0
      },
      ispublished:{
        type:Boolean,
        default:false
      },
      owner:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
      }

},{
    timestamps:true
});

videoschema.plugin(mongooseAggregatePalginate);

export const Video = mongoose.model("Video", videoschema);