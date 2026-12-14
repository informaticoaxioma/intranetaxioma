import { useState, useEffect } from "react";
import { createEvent, getEvents, deleteEvent } from "../../services/api";
import { useNavigate } from "react-router-dom";


import {
  Box,
  Typography,
  Paper,
  Button,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  Divider,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";


const eventTypeColors = {
  capacitacion: { bg: "#E8F5E9", text: "#2E7D32", border: "#2E7D32" },
  evento: { bg: "#FFF3E0", text: "#E65100", border: "#E65100" },
  cumpleanos: { bg: "#FFEBEE", text: "#C62828", border: "#C62828" },
  festivo: { bg: "#F3E5F5", text: "#7B1FA2", border: "#7B1FA2" },
}

const defaultTypeColors = { bg: "#F5F1EB", text: "#6a1936", border: "#6a1936" }

const getTypeColors = (type) => eventTypeColors[type] || defaultTypeColors

// "Capacitación" -> "capacitacion", "Cumpleaños" -> "cumpleanos"
const normalizeType = (type) =>
  type
    ? type.toString().trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    : ""

const emptyEvent = {
  titulo: "",
  fecha: "",
  hora_inicio: "",
  hora_fin: "",
  tipo: "",
  ubicacion: "",
  descripcion: "",
}

const eventTypeLabels = {
  capacitacion: "Capacitacion",
  evento: "Evento",
  cumpleanos: "Cumpleaños",
  festivo: "Festivo",
}

const DAYS = ["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"]
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
]

export default function CalendarPage() {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());

  const [selectedDate, setSelectedDate] = useState(null);

  const [selectedEvent, setSelectedEvent] = useState(null);

  const [isNewEventOpen, setIsNewEventOpen] = useState(false);
  const [eventos, setEventos] = useState([]);
  const user = JSON.parse(localStorage.getItem("user"));

  const handleDeleteEvent = async (id) => {
    if (window.confirm("¿Estás seguro de que deseas eliminar este evento?")) {
      try {
        await deleteEvent(id);
        setEventos((prev) => prev.filter((event) => event.id !== id));
        setSelectedEvent(null);
        alert("Evento eliminado correctamente");
      } catch (error) {
        console.error(error);
        alert(error.message || "Error al eliminar el evento");
      }
    }
  };

  const [newEvent, setNewEvent] = useState(emptyEvent);
  const [isSaving, setIsSaving] = useState(false);

  const cargarEventos = async () => {
    try {
      const data = await getEvents();

      const eventosFormateados = data.map(evento => ({
        id: evento.id,
        title: evento.titulo,
        date: new Date(`${evento.fecha}T00:00:00`),
        startTime: evento.hora_inicio,
        endTime: evento.hora_fin,
        type: normalizeType(evento.tipo),
        location: evento.ubicacion,
        description: evento.descripcion,
      }));

      setEventos(eventosFormateados);
    } catch (error) {
      console.error("Error cargando eventos", error);
    }
  };

  const closeNewEvent = () => {
    setIsNewEventOpen(false);
    setNewEvent(emptyEvent);
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const daysInMonth = lastDay.getDate();

    let startingDay = firstDay.getDay() - 1;

    if (startingDay === -1) {
      startingDay = 6;
    }

    return {
      daysInMonth,
      startingDay,
    };
  };

  const { daysInMonth, startingDay } =
    getDaysInMonth(currentDate);

  const getEventsForFullDate = (date) =>
    eventos.filter(
      (event) =>
        event.date.getDate() === date.getDate() &&
        event.date.getMonth() === date.getMonth() &&
        event.date.getFullYear() === date.getFullYear()
    );

  const getEventsForDate = (day) =>
    getEventsForFullDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    );

  const prevMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1
      )
    );
  };

  const nextMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        1
      )
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const isToday = (day) => {
    const today = new Date();

    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const handleDayClick = (day) => {
    const clickedDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );

    setSelectedDate(clickedDate);
  };

  const handleCreateEvent = async () => {
    const faltantes = Object.entries({
      titulo: "Título",
      fecha: "Fecha",
      tipo: "Tipo",
      hora_inicio: "Hora inicio",
      hora_fin: "Hora fin",
      ubicacion: "Ubicación",
      descripcion: "Descripción",
    })
      .filter(([key]) => !newEvent[key]?.toString().trim())
      .map(([, label]) => label);

    if (faltantes.length > 0) {
      alert(`Completa los siguientes campos: ${faltantes.join(", ")}`);
      return;
    }

    if (newEvent.hora_fin <= newEvent.hora_inicio) {
      alert("La hora de fin debe ser posterior a la hora de inicio");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        titulo: newEvent.titulo,
        fecha: newEvent.fecha,
        hora_inicio: newEvent.hora_inicio,
        hora_fin: newEvent.hora_fin,
        tipo: newEvent.tipo,
        ubicacion: newEvent.ubicacion,
        descripcion: newEvent.descripcion,
      };
      await createEvent(payload);
      await cargarEventos();
      closeNewEvent();
      alert("Evento creado correctamente");
    } catch (error) {
      console.error(error);
      alert(
        error.message ||
        "Error al crear evento"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const upcomingEvents = eventos
    .filter((event) => event.date >= startOfToday)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 5);

  useEffect(() => {
    cargarEventos();
  }, []);


  return (
    <>
      <Box className="max-w-[1400px] mx-auto p-6">
        {/* Header */}
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, mb: 4 }}>
          <Box>
            <Typography variant="h4" sx={{ color: "#4A1C23", fontWeight: 700 }}>
              Calendario
            </Typography>
            <Typography variant="body2" sx={{ color: "#722F37", mt: 0.5 }}>
              Gestiona tus eventos y reuniones
            </Typography>
          </Box>
          {
            user?.role === "admin" && (
              <Button
                variant="contained"
                startIcon={<AddIcon className="w-5 h-5" />}
                onClick={() => setIsNewEventOpen(true)}
                className="!bg-[#6a1936] hover:!bg-[#4a1025]"
                sx={{ width: { xs: "100%", sm: "auto" } }}
              >
                Nuevo Evento
              </Button>)
          }
        </Box>

        <Box sx={{ display: "flex", flexDirection: { xs: "column", lg: "row" }, gap: 3 }}>
          {/* Calendar Grid */}
          <Paper sx={{ flex: 1, minWidth: 0, p: { xs: 1.5, sm: 3 }, borderRadius: 3 }}>
            {/* Calendar Header */}
            <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: "center", gap: 2, mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <IconButton onClick={prevMonth} sx={{ color: "#722F37", p: { xs: 0.5, sm: 1 } }}>
                  <ChevronLeftIcon />
                </IconButton>
                <Typography variant="h5" sx={{ color: "#4A1C23", fontWeight: 600, minWidth: { xs: 150, sm: 200 }, textAlign: "center", fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
                  {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
                </Typography>
                <IconButton onClick={nextMonth} sx={{ color: "#722F37", p: { xs: 0.5, sm: 1 } }}>
                  <ChevronRightIcon />
                </IconButton>
              </Box>
              <Button
                variant="outlined"
                onClick={goToToday}
                sx={{
                  borderColor: "#722F37",
                  color: "#722F37",
                  "&:hover": { borderColor: "#4A1C23", bgcolor: "#F5F1EB" },
                  textTransform: "none",
                  width: { xs: "100%", sm: "auto" }
                }}
              >
                Hoy
              </Button>
            </Box>

            {/* Days Header */}
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 1, mb: 2 }}>
              {DAYS.map(day => (
                <Box
                  key={day}
                  sx={{
                    textAlign: "center",
                    py: 1,
                    fontWeight: 600,
                    color: "#722F37",
                    fontSize: { xs: "0.75rem", sm: "0.875rem" },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{day}</Box>
                  <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>{day[0]}</Box>
                </Box>
              ))}
            </Box>

            {/* Calendar Days */}
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 1 }}>
              {/* Empty cells for days before the first day of the month */}
              {Array.from({ length: startingDay }).map((_, index) => (
                <Box key={`empty-${index}`} sx={{ height: { xs: 60, sm: 110, md: 130 } }} />
              ))}              {/* Days of the month */}
              {Array.from({ length: daysInMonth }).map((_, index) => {
                const day = index + 1
                const dayEvents = getEventsForDate(day)
                const isCurrentDay = isToday(day)

                return (
                  <Paper
                    key={day}
                    onClick={() => handleDayClick(day)}
                    sx={{
                      height: { xs: 60, sm: 110, md: 130 },
                      minWidth: 0,
                      overflow: "hidden",
                      p: { xs: 0.5, sm: 1 },
                      cursor: "pointer",
                      border: isCurrentDay ? "2px solid #722F37" : "1px solid #E8E0D5",
                      bgcolor: isCurrentDay ? "#FDF8F8" : "white",
                      transition: "all 0.2s",
                      "&:hover": {
                        boxShadow: 2,
                        borderColor: "#722F37",
                      },
                    }}
                  >
                    <Typography
                      sx={{
                        fontWeight: isCurrentDay ? 700 : 500,
                        color: isCurrentDay ? "#722F37" : "#4A1C23",
                        fontSize: { xs: "0.75rem", sm: "0.875rem" },
                        mb: 0.5,
                      }}
                    >
                      {day}
                    </Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, overflow: "hidden" }}>
                      {dayEvents.slice(0, 2).map((event) => (
                        <Chip
                          key={event.id}
                          label={event.title}
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedEvent(event)
                          }}
                          sx={{
                            height: { xs: 8, sm: "auto" },
                            minHeight: { xs: 8, sm: 16 },
                            flexShrink: 0,
                            justifyContent: "flex-start",
                            fontSize: "0.65rem",
                            bgcolor: getTypeColors(event.type).bg,
                            color: getTypeColors(event.type).text,
                            borderLeft: `3px solid ${getTypeColors(event.type).border}`,
                            borderRadius: 1,
                            maxWidth: "100%",
                            minWidth: { xs: 8, sm: "auto" },
                            p: 0,
                            "& .MuiChip-label": {
                              display: { xs: "none", sm: "-webkit-box" },
                              WebkitBoxOrient: "vertical",
                              WebkitLineClamp: 3,
                              whiteSpace: "normal",
                              wordBreak: "break-word",
                              overflow: "hidden",
                              lineHeight: 1.2,
                              maxWidth: "100%",
                              px: 0.5,
                              py: 0.25,
                            },
                          }}
                        />
                      ))}
                      {dayEvents.length > 2 && (
                        <Typography sx={{ fontSize: "0.65rem", color: "#722F37", fontWeight: 500, lineHeight: 1, display: { xs: "none", sm: "block" } }}>
                          +{dayEvents.length - 2} mas
                        </Typography>
                      )}
                    </Box>
                  </Paper>
                )
              })}
            </Box>

            {/* Legend */}
            <Box sx={{ display: "flex", gap: 2, mt: 3, flexWrap: "wrap" }}>
              {Object.entries(eventTypeLabels).map(([key, label]) => (
                <Box key={key} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Box
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      bgcolor: eventTypeColors[key].bg,
                      border: `2px solid ${eventTypeColors[key].border}`,
                    }}
                  />
                  <Typography sx={{ fontSize: "0.75rem", color: "#4A1C23" }}>{label}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          {/* Sidebar - Upcoming Events */}
          <Paper sx={{ width: { xs: "100%", lg: 320 }, p: 3, borderRadius: 3, alignSelf: "flex-start", overflow: "hidden" }}>
            <Typography variant="h6" sx={{ color: "#4A1C23", fontWeight: 600, mb: 2 }}>
              Proximos Eventos
            </Typography>
            <List sx={{ p: 0 }}>
              {upcomingEvents.map((event, index) => (
                <Box key={event.id}>
                  <ListItem
                    sx={{
                      px: 0,
                      py: 1.5,
                      cursor: "pointer",
                      "&:hover": { bgcolor: "#F5F1EB" },
                      borderRadius: 2,
                      minWidth: 0,
                    }}
                    onClick={() => setSelectedEvent(event)}
                  >
                    <Box
                      sx={{
                        width: 4,
                        height: 40,
                        borderRadius: 2,
                        bgcolor: getTypeColors(event.type).border,
                        mr: 2,
                      }}
                    />
                    <ListItemText
                      primary={
                        <Typography noWrap sx={{ fontWeight: 500, color: "#4A1C23", fontSize: "0.9rem", maxWidth: "100%" }}>
                          {event.title}
                        </Typography>
                      }
                      secondary={
                        <Box
                          component="span"
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mt: 0.5,
                            maxWidth: "100%",
                            overflow: "hidden",
                          }}
                        >
                          {event.type && (
                            <>
                              <Typography
                                component="span"
                                noWrap
                                sx={{
                                  fontSize: "0.75rem",
                                  color: getTypeColors(event.type).text,
                                  fontWeight: "bold",
                                }}
                              >
                                {eventTypeLabels[event.type] || event.type}
                              </Typography>
                              <Typography
                                component="span"
                                noWrap
                                sx={{
                                  fontSize: "0.75rem",
                                  color: "#999",
                                }}
                              >
                                |
                              </Typography>
                            </>
                          )}

                          <Typography
                            component="span"
                            noWrap
                            sx={{
                              fontSize: "0.75rem",
                              color: "#722F37",
                            }}
                          >
                            {event.date.getDate()}
                            {" "}
                            {MONTHS[event.date.getMonth()].slice(0, 3)}
                          </Typography>

                          <Typography
                            component="span"
                            noWrap
                            sx={{
                              fontSize: "0.75rem",
                              color: "#999",
                            }}
                          >
                            |
                          </Typography>

                          <Typography
                            component="span"
                            noWrap
                            sx={{
                              fontSize: "0.75rem",
                              color: "#722F37",
                            }}
                          >
                            {event.startTime}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < upcomingEvents.length - 1 && <Divider />}
                </Box>
              ))}
            </List>

            {selectedDate && (
              <Box sx={{ mt: 3, pt: 3, borderTop: "1px solid #E8E0D5" }}>
                <Typography variant="subtitle2" sx={{ color: "#4A1C23", fontWeight: 600, mb: 1 }}>
                  {selectedDate.getDate()} de {MONTHS[selectedDate.getMonth()]} de {selectedDate.getFullYear()}
                </Typography>
                {getEventsForFullDate(selectedDate).length > 0 ? (
                  <List sx={{ p: 0 }}>
                    {getEventsForFullDate(selectedDate).map(event => (
                      <ListItem
                        key={event.id}
                        sx={{
                          px: 1,
                          py: 1,
                          cursor: "pointer",
                          borderRadius: 1,
                          "&:hover": { bgcolor: "#F5F1EB" },
                          borderLeft: `3px solid ${getTypeColors(event.type).border}`,
                          mb: 0.5
                        }}
                        onClick={() => setSelectedEvent(event)}
                      >
                        <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0, width: "100%" }}>
                          <Typography sx={{ fontWeight: 500, color: "#4A1C23", fontSize: "0.875rem" }}>
                            {event.title}
                          </Typography>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.25 }}>
                            {event.type && (
                              <Typography
                                sx={{
                                  fontSize: "0.75rem",
                                  color: getTypeColors(event.type).text,
                                  fontWeight: "bold",
                                }}
                              >
                                {eventTypeLabels[event.type] || event.type}
                              </Typography>
                            )}
                            {event.type && (
                              <Typography sx={{ fontSize: "0.75rem", color: "#999" }}>
                                |
                              </Typography>
                            )}
                            <Typography sx={{ fontSize: "0.75rem", color: "text.secondary" }}>
                              {event.startTime} - {event.endTime}
                            </Typography>
                          </Box>
                        </Box>
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Typography sx={{ fontSize: "0.875rem", color: "#999" }}>
                    No hay eventos programados
                  </Typography>
                )}
              </Box>
            )}
          </Paper>
        </Box>

        {/* Event Detail Dialog */}
        <Dialog
          open={!!selectedEvent}
          onClose={() => setSelectedEvent(null)}
          maxWidth="sm"
          fullWidth
        >
          {selectedEvent && (
            <>
              <DialogTitle sx={{ bgcolor: getTypeColors(selectedEvent.type).bg, pb: 2 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box>
                    <Typography
                      sx={{
                        color: getTypeColors(selectedEvent.type).text,
                        fontWeight: "bold",
                        fontSize: "0.85rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        mb: 0.5,
                      }}
                    >
                      {eventTypeLabels[selectedEvent.type] || selectedEvent.type}
                    </Typography>
                    <Typography variant="h6" sx={{ color: "#4A1C23", fontWeight: 600 }}>
                      {selectedEvent.title}
                    </Typography>
                  </Box>
                  <IconButton onClick={() => setSelectedEvent(null)} sx={{ color: "#4A1C23" }}>
                    <CloseIcon />
                  </IconButton>
                </Box>
              </DialogTitle>
              <DialogContent sx={{ mt: 2 }}>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>

                    <Box>
                      <Typography sx={{ fontSize: "0.875rem", color: "#4A1C23" }}>
                        {selectedEvent.date.getDate()} de {MONTHS[selectedEvent.date.getMonth()]} de {selectedEvent.date.getFullYear()}
                      </Typography>
                      <Typography sx={{ fontSize: "0.875rem", color: "#722F37" }}>
                        {selectedEvent.startTime} - {selectedEvent.endTime}
                      </Typography>
                    </Box>
                  </Box>

                  {selectedEvent.location && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>

                      <Typography sx={{ fontSize: "0.875rem", color: "#4A1C23" }}>
                        {selectedEvent.location}
                      </Typography>
                    </Box>
                  )}

                  {selectedEvent.description && (
                    <Box sx={{ mt: 1 }}>
                      <Typography sx={{ fontSize: "0.875rem", fontWeight: 500, color: "#4A1C23", mb: 0.5 }}>
                        Descripcion
                      </Typography>
                      <Typography sx={{ fontSize: "0.875rem", color: "#666" }}>
                        {selectedEvent.description}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </DialogContent>
              <DialogActions sx={{ p: 2, pt: 0 }}>
                <Button
                  variant="outlined"
                  onClick={() => setSelectedEvent(null)}
                  sx={{
                    borderColor: "#722F37",
                    color: "#722F37",
                    textTransform: "none",
                  }}
                >
                  Cerrar
                </Button>
                {user?.role === "admin" && (
                  <>
                    <Button
                      variant="contained"
                      onClick={() => navigate(`/dashboard/calendar/editar/${selectedEvent.id}`)}
                      sx={{
                        bgcolor: "#722F37",
                        "&:hover": { bgcolor: "#4A1C23" },
                        textTransform: "none",
                      }}
                    >
                      Editar Evento
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      onClick={() => handleDeleteEvent(selectedEvent.id)}
                      sx={{
                        textTransform: "none",
                      }}
                    >
                      Eliminar Evento
                    </Button>
                  </>
                )}
              </DialogActions>
            </>
          )}
        </Dialog>

        {/* New Event Dialog */}
        <Dialog
          open={isNewEventOpen}
          onClose={closeNewEvent}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ borderBottom: "1px solid #E8E0D5" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="h6" sx={{ color: "#4A1C23", fontWeight: 600 }}>
                Nuevo Evento
              </Typography>
              <IconButton onClick={closeNewEvent} sx={{ color: "#4A1C23" }}>
                <CloseIcon />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent sx={{ mt: 2 }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
              <TextField
                label="Titulo del evento"
                fullWidth
                value={newEvent.titulo}
                onChange={(e) => setNewEvent({ ...newEvent, titulo: e.target.value })}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "&.Mui-focused fieldset": { borderColor: "#722F37" },
                  },
                  "& .MuiInputLabel-root.Mui-focused": { color: "#722F37" },
                }}
              />

              <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2 }}>
                <TextField
                  label="Fecha"
                  type="date"
                  fullWidth
                  value={newEvent.fecha}
                  onChange={(e) =>
                    setNewEvent({
                      ...newEvent,
                      fecha: e.target.value,
                    })
                  }
                  slotProps={{
                    inputLabel: {
                      shrink: true,
                    },
                  }}
                />
                <FormControl fullWidth>
                  <InputLabel sx={{ "&.Mui-focused": { color: "#722F37" } }}>Tipo</InputLabel>
                  <Select
                    value={newEvent.tipo}
                    label="Tipo"
                    onChange={(e) => setNewEvent({ ...newEvent, tipo: e.target.value })}
                    sx={{
                      "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#722F37" },
                    }}
                  >
                    {Object.entries(eventTypeLabels).map(([key, label]) => (
                      <MenuItem key={key} value={key}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2 }}>
                <TextField
                  label="Hora inicio"
                  type="time"
                  variant="outlined"
                  fullWidth
                  value={newEvent.hora_inicio}
                  onChange={(e) =>
                    setNewEvent({
                      ...newEvent,
                      hora_inicio: e.target.value,
                    })
                  }
                  sx={{
                    mt: 1,
                    "& .MuiOutlinedInput-root": {
                      "&.Mui-focused fieldset": {
                        borderColor: "#722F37",
                      },
                    },
                    "& .MuiInputLabel-root": {
                      backgroundColor: "#fff",
                      px: 0.5,
                    },
                    "& .MuiInputLabel-root.Mui-focused": {
                      color: "#722F37",
                    },
                  }}
                />
                <TextField
                  label="Hora fin"
                  type="time"
                  variant="outlined"
                  fullWidth
                  value={newEvent.hora_fin}
                  onChange={(e) =>
                    setNewEvent({
                      ...newEvent,
                      hora_fin: e.target.value,
                    })
                  }
                  sx={{
                    mt: 1,
                    "& .MuiOutlinedInput-root": {
                      "&.Mui-focused fieldset": {
                        borderColor: "#722F37",
                      },
                    },
                    "& .MuiInputLabel-root": {
                      backgroundColor: "#fff",
                      px: 0.5,
                    },
                    "& .MuiInputLabel-root.Mui-focused": {
                      color: "#722F37",
                    },
                  }}
                />
              </Box>

              <TextField
                label="Ubicacion"
                fullWidth
                value={newEvent.ubicacion}
                onChange={(e) => setNewEvent({ ...newEvent, ubicacion: e.target.value })}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "&.Mui-focused fieldset": { borderColor: "#722F37" },
                  },
                  "& .MuiInputLabel-root.Mui-focused": { color: "#722F37" },
                }}
              />
              <TextField
                label="Descripcion"
                fullWidth
                multiline
                rows={3}
                value={newEvent.descripcion}
                onChange={(e) => setNewEvent({ ...newEvent, descripcion: e.target.value })}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "&.Mui-focused fieldset": { borderColor: "#722F37" },
                  },
                  "& .MuiInputLabel-root.Mui-focused": { color: "#722F37" },
                }}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button
              variant="outlined"
              onClick={closeNewEvent}
              sx={{
                borderColor: "#722F37",
                color: "#722F37",
                textTransform: "none",
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="contained"
              onClick={handleCreateEvent}
              disabled={isSaving}
              sx={{
                bgcolor: "#722F37",
                "&:hover": { bgcolor: "#4A1C23" },
                textTransform: "none",
              }}
            >
              {isSaving ? "Guardando..." : "Crear Evento"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </>
  )
}
