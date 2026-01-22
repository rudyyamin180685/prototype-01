import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "sonner";
import Sidebar from "../components/Sidebar";
import LiveMap from "../components/LiveMap";
import PersonnelPanel from "../components/PersonnelPanel";
import PersonnelDetails from "../components/PersonnelDetails";
import AlertsPanel from "../components/AlertsPanel";
import PatrolTasksPanel from "../components/PatrolTasksPanel";
import DutyRosterPanel from "../components/DutyRosterPanel";
import AddPersonnelModal from "../components/AddPersonnelModal";
import AddZoneModal from "../components/AddZoneModal";
import CreatePatrolTaskModal from "../components/CreatePatrolTaskModal";
import CreateDutyScheduleModal from "../components/CreateDutyScheduleModal";
import StatsCards from "../components/StatsCards";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user, onLogout }) {
  const [personnel, setPersonnel] = useState([]);
  const [zones, setZones] = useState([]);
  const [selectedPersonnel, setSelectedPersonnel] = useState(null);
  const [showAddPersonnel, setShowAddPersonnel] = useState(false);
  const [showAddZone, setShowAddZone] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [showPatrolTasks, setShowPatrolTasks] = useState(false);
  const [showDutyRoster, setShowDutyRoster] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateSchedule, setShowCreateSchedule] = useState(false);
  const [ws, setWs] = useState(null);

  const fetchPersonnel = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/personnel`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPersonnel(response.data);
    } catch (error) {
      toast.error('Failed to fetch personnel');
    }
  };

  const fetchZones = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/zones`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setZones(response.data);
    } catch (error) {
      toast.error('Failed to fetch zones');
    }
  };

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Handle alerts data if needed
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
    }
  };

  const connectWebSocket = () => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const socket = new WebSocket(`${wsUrl}/api/ws`);

    socket.onopen = () => {
      console.log('WebSocket connected');
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      if (message.type === 'location') {
        const update = message.data;
        setPersonnel((prev) =>
          prev.map((p) =>
            p.id === update.id
              ? { ...p, latitude: update.latitude, longitude: update.longitude, last_updated: update.last_updated }
              : p
          )
        );
      } else if (message.type === 'alert') {
        const alert = message.data;
        toast.error(alert.message, {
          duration: 5000,
          icon: alert.severity === 'critical' ? '🚨' : '⚠️',
        });
        // Refresh alerts list if needed
        fetchAlerts();
      }
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onclose = () => {
      console.log('WebSocket disconnected');
      setTimeout(connectWebSocket, 5000);
    };

    setWs(socket);
  };

  useEffect(() => {
    fetchPersonnel();
    fetchZones();
    connectWebSocket();

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const handleAddPersonnel = async (data) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/personnel`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Personnel added successfully');
      fetchPersonnel();
      setShowAddPersonnel(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add personnel');
    }
  };

  const handleDeletePersonnel = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/personnel/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Personnel deleted successfully');
      fetchPersonnel();
      setSelectedPersonnel(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete personnel');
    }
  };

  const handleAddZone = async (data) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/zones`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Zone added successfully');
      fetchZones();
      setShowAddZone(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add zone');
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar
        user={user}
        onLogout={onLogout}
        onAddPersonnel={() => setShowAddPersonnel(true)}
        onAddZone={() => setShowAddZone(true)}
        onShowAlerts={() => {
          setShowAlerts(true);
          setShowPatrolTasks(false);
          setShowDutyRoster(false);
          setSelectedPersonnel(null);
        }}
        onShowPatrolTasks={() => {
          setShowPatrolTasks(true);
          setShowAlerts(false);
          setShowDutyRoster(false);
          setSelectedPersonnel(null);
        }}
        onShowDutyRoster={() => {
          setShowDutyRoster(true);
          setShowAlerts(false);
          setShowPatrolTasks(false);
          setSelectedPersonnel(null);
        }}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-heading font-semibold text-foreground">Real-Time Tracking</h1>
              <p className="text-sm text-muted-foreground">Monitor personnel locations in real-time</p>
            </div>
            <StatsCards personnel={personnel} zones={zones} />
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 relative">
            <LiveMap
              personnel={personnel}
              zones={zones}
              onSelectPersonnel={setSelectedPersonnel}
              selectedPersonnel={selectedPersonnel}
            />
          </div>

          <motion.div
            initial={{ x: 300 }}
            animate={{ x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="w-80 border-l border-border bg-background overflow-y-auto"
          >
            {showAlerts ? (
              <AlertsPanel
                onClose={() => setShowAlerts(false)}
              />
            ) : showPatrolTasks ? (
              <PatrolTasksPanel
                onClose={() => setShowPatrolTasks(false)}
                onCreateTask={() => setShowCreateTask(true)}
                userRole={user.role}
              />
            ) : showDutyRoster ? (
              <DutyRosterPanel
                onClose={() => setShowDutyRoster(false)}
                onCreateSchedule={() => setShowCreateSchedule(true)}
                userRole={user.role}
              />
            ) : selectedPersonnel ? (
              <PersonnelDetails
                personnel={selectedPersonnel}
                onClose={() => setSelectedPersonnel(null)}
                onDelete={handleDeletePersonnel}
                userRole={user.role}
              />
            ) : (
              <PersonnelPanel
                personnel={personnel}
                onSelectPersonnel={(p) => {
                  setSelectedPersonnel(p);
                  setShowAlerts(false);
                  setShowPatrolTasks(false);
                  setShowDutyRoster(false);
                }}
              />
            )}
          </motion.div>
        </div>
      </div>

      {showAddPersonnel && (
        <AddPersonnelModal
          onClose={() => setShowAddPersonnel(false)}
          onAdd={handleAddPersonnel}
        />
      )}

      {showAddZone && (
        <AddZoneModal
          onClose={() => setShowAddZone(false)}
          onAdd={handleAddZone}
        />
      )}

      {showCreateTask && (
        <CreatePatrolTaskModal
          onClose={() => setShowCreateTask(false)}
          onTaskCreated={() => {
            toast.success('Task created successfully');
            setShowPatrolTasks(true);
          }}
        />
      )}

      {showCreateSchedule && (
        <CreateDutyScheduleModal
          onClose={() => setShowCreateSchedule(false)}
          onScheduleCreated={() => {
            toast.success('Schedule created successfully');
            setShowDutyRoster(true);
          }}
        />
      )}
    </div>
  );
}
