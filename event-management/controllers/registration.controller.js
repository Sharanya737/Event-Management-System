const Registration = require("../models/Registration");
const Event = require("../models/Event");

// @desc    Register for an event
// @route   POST /api/registrations
// @access  Private (user)
const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.body;

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (event.status !== "approved") {
      return res.status(400).json({ message: "This event is not open for registration" });
    }

    if (new Date(event.date) < new Date()) {
      return res.status(400).json({ message: "Cannot register for a past event" });
    }

    // Check capacity
    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({ message: "Event is fully booked. No seats available." });
    }

    // Check duplicate registration
    const existing = await Registration.findOne({
      event: eventId,
      user: req.user._id,
      status: "active",
    });
    if (existing) {
      return res.status(400).json({ message: "You are already registered for this event" });
    }

    // Create registration and increment count atomically
    const registration = await Registration.create({
      event: eventId,
      user: req.user._id,
    });

    await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: 1 } });

    await registration.populate("event", "title date time location");
    res.status(201).json({ success: true, registration });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @desc    Cancel a registration
// @route   DELETE /api/registrations/:id
// @access  Private (user who registered)
const cancelRegistration = async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id).populate("event");
    if (!registration) return res.status(404).json({ message: "Registration not found" });

    const isOwner = registration.user.toString() === req.user._id.toString();
    if (!isOwner) {
      return res.status(403).json({ message: "Not authorized to cancel this registration" });
    }

    if (registration.status === "cancelled") {
      return res.status(400).json({ message: "Registration is already cancelled" });
    }

    if (new Date(registration.event.date) < new Date()) {
      return res.status(400).json({ message: "Cannot cancel registration for a past event" });
    }

    registration.status = "cancelled";
    await registration.save();

    // Decrement count
    await Event.findByIdAndUpdate(registration.event._id, {
      $inc: { registeredCount: -1 },
    });

    res.json({ success: true, message: "Registration cancelled successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get my registrations
// @route   GET /api/registrations/my
// @access  Private (user)
const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({
      user: req.user._id,
      status: "active",
    })
      .populate("event", "title description date time location capacity registeredCount status category")
      .sort({ registeredAt: -1 });

    res.json({ success: true, count: registrations.length, registrations });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get all registrations for a specific event
// @route   GET /api/registrations/event/:eventId
// @access  Private (organizer of the event, admin)
const getEventRegistrations = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view these registrations" });
    }

    const registrations = await Registration.find({
      event: req.params.eventId,
      status: "active",
    })
      .populate("user", "name email")
      .sort({ registeredAt: -1 });

    res.json({
      success: true,
      eventTitle: event.title,
      capacity: event.capacity,
      registered: registrations.length,
      remaining: event.capacity - registrations.length,
      registrations,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventRegistrations,
};
