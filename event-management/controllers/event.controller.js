const Event = require("../models/Event");

// @desc    Get all approved events with filters
// @route   GET /api/events
// @access  Public
const getAllEvents = async (req, res) => {
  try {
    const { date, location, category, page = 1, limit = 10 } = req.query;
    const filter = { status: "approved" };

    if (location) filter.location = { $regex: location, $options: "i" };
    if (category) filter.category = category;

    // Filter by date (events on or after given date)
    if (date) {
      const from = new Date(date);
      from.setHours(0, 0, 0, 0);
      const to = new Date(date);
      to.setHours(23, 59, 59, 999);
      filter.date = { $gte: from, $lte: to };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Event.countDocuments(filter);
    const events = await Event.find(filter)
      .populate("organizer", "name email")
      .sort({ date: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      events,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get upcoming events (next 7 days)
// @route   GET /api/events/upcoming
// @access  Public
const getUpcomingEvents = async (req, res) => {
  try {
    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(now.getDate() + 7);

    const events = await Event.find({
      status: "approved",
      date: { $gte: now, $lte: next7Days },
    })
      .populate("organizer", "name email")
      .sort({ date: 1 })
      .limit(20);

    res.json({ success: true, count: events.length, events });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
const getEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate("organizer", "name email");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ success: true, event });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Create an event
// @route   POST /api/events
// @access  Private (organizer, admin)
const createEvent = async (req, res) => {
  try {
    const event = await Event.create({
      ...req.body,
      organizer: req.user._id,
      // Admin-created events are auto-approved
      status: req.user.role === "admin" ? "approved" : "pending",
    });
    res.status(201).json({ success: true, event });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (organizer who created it, admin)
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update this event" });
    }

    // If organizer edits an approved event, reset to pending for re-approval
    if (isOwner && req.user.role !== "admin" && event.status === "approved") {
      req.body.status = "pending";
    }

    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, event: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (organizer who created it, admin)
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this event" });
    }

    await event.deleteOne();
    res.json({ success: true, message: "Event deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Approve or reject an event (admin only)
// @route   PATCH /api/events/:id/approval
// @access  Private (admin)
const updateEventApproval = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("organizer", "name email");

    if (!event) return res.status(404).json({ message: "Event not found" });

    res.json({ success: true, message: `Event ${status}`, event });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @desc    Get events created by logged-in organizer
// @route   GET /api/events/my-events
// @access  Private (organizer, admin)
const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.user._id }).sort({ date: 1 });
    res.json({ success: true, count: events.length, events });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get all pending events (admin only)
// @route   GET /api/events/pending
// @access  Private (admin)
const getPendingEvents = async (req, res) => {
  try {
    const events = await Event.find({ status: "pending" })
      .populate("organizer", "name email")
      .sort({ createdAt: -1 });
    res.json({ success: true, count: events.length, events });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllEvents,
  getUpcomingEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventApproval,
  getMyEvents,
  getPendingEvents,
};
