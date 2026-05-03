import mongoose, { Document, Types, Schema } from "mongoose";

export interface IRestaurant {
  user: Types.ObjectId;
  restaurantName: string;
  city: string;
  country: string;
  deliveryTime: number;
  cuisines: string[];
  imageUrl: string;
  menus: Types.ObjectId[];
  rating?: number;
  isOpen?: boolean;
}

export interface IRestaurantDocument extends IRestaurant, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const restaurantSchema = new mongoose.Schema<IRestaurantDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    restaurantName: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      index: true,
    },
    country: {
      type: String,
      required: true,
      index: true,
    },
    deliveryTime: {
      type: Number,
      required: true,
      min: 1,
    },
    cuisines: [
      {
        type: String,
        required: true,
        index: true,
      },
    ],
    menus: [
      {
        type: Schema.Types.ObjectId,
        ref: "Menu",
      },
    ],
    imageUrl: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// ✅ Add a compound text index for fast search across name/cuisines/city/country
restaurantSchema.index({
  restaurantName: "text",
  cuisines: "text",
  city: "text",
  country: "text",
});

// Optional: frequently used query optimization
restaurantSchema.index({ createdAt: -1 });

export const Restaurant = mongoose.model<IRestaurantDocument>(
  "Restaurant",
  restaurantSchema
);
