const mongoose = require("mongoose");

const EventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    time: {
      type: String,
      required: [true, "Event time is required"], // e.g. "10:00 AM"
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [1, "Capacity must be at least 1"],
    },
    registeredCount: {
      type: Number,
      default: 0,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },
    category: {
      type: String,
      enum: ["tech", "music", "sports", "education", "business", "art", "health", "other"],
      default: "other",
    },
    image: { type: String },
    isFree: { type: Boolean, default: true },
    price: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Index for filtering
EventSchema.index({ date: 1, location: 1, status: 1, category: 1 });

// Virtual: is the event full?
EventSchema.virtual("isFull").get(function () {
  return this.registeredCount >= this.capacity;
});

EventSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Event", EventSchema);
