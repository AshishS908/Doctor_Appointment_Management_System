const express = require("express");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const requireLogin = require("../middleware/auth");

const router = express.Router();

function isFutureDate(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date > new Date();
}

function isSlotConflict(error) {
  return error.code === 11000;
}

router.use(requireLogin);

router.post("/", async (req, res) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({ message: "Only patients can book appointments" });
  }

  const { doctorId, appointmentDate } = req.body;

  if (!mongoose.isValidObjectId(doctorId) || !isFutureDate(appointmentDate)) {
    return res.status(400).json({ message: "Enter a valid doctor ID and a future appointment date" });
  }

  const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
  if (!doctor) {
    return res.status(404).json({ message: "Doctor not found" });
  }

  try {
    const appointment = await Appointment.create({
      patientId: req.user.id,
      doctorId,
      appointmentDate: new Date(appointmentDate)
    });

    return res.status(201).json({
      message: "Appointment booked",
      appointment
    });
  } catch (error) {
    if (isSlotConflict(error)) {
      return res.status(409).json({ message: "This doctor already has an appointment at that time" });
    }
    throw error;
  }
});

router.get("/", async (req, res) => {
  const filter = req.user.role === "doctor"
    ? { doctorId: req.user.id }
    : { patientId: req.user.id };

  const appointments = await Appointment.find(filter)
    .populate("patientId", "name email")
    .populate("doctorId", "name email")
    .sort({ appointmentDate: 1 });

  return res.json(appointments);
});

router.patch("/:id/reschedule", async (req, res) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({ message: "Only patients can reschedule appointments" });
  }

  if (!mongoose.isValidObjectId(req.params.id) || !isFutureDate(req.body.appointmentDate)) {
    return res.status(400).json({ message: "Enter a valid appointment ID and future date" });
  }

  const appointment = await Appointment.findOne({
    _id: req.params.id,
    patientId: req.user.id,
    status: "booked"
  });

  if (!appointment) {
    return res.status(404).json({ message: "Booked appointment not found" });
  }

  appointment.appointmentDate = new Date(req.body.appointmentDate);

  try {
    await appointment.save();
    return res.json({ message: "Appointment rescheduled", appointment });
  } catch (error) {
    if (isSlotConflict(error)) {
      return res.status(409).json({ message: "This doctor already has an appointment at that time" });
    }
    throw error;
  }
});

router.patch("/:id/cancel", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Enter a valid appointment ID" });
  }

  const filter = req.user.role === "doctor"
    ? { _id: req.params.id, doctorId: req.user.id, status: "booked" }
    : { _id: req.params.id, patientId: req.user.id, status: "booked" };

  const appointment = await Appointment.findOneAndUpdate(
    filter,
    { status: "cancelled" },
    { new: true }
  );

  if (!appointment) {
    return res.status(404).json({ message: "Booked appointment not found" });
  }

  return res.json({ message: "Appointment cancelled", appointment });
});

module.exports = router;
