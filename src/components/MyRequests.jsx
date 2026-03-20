import React, { useEffect, useState } from "react";
import axios from "axios";

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const user = JSON.parse(localStorage.getItem("user"));

  const STAGES = [
    "client_request", "admin_assigns", "agent_contacts", "client_confirms",
    "property_visit", "registration", "complaint_closed", "feedback"
  ];

  useEffect(() => {
    const fetchMyRequests = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/client/my-requests/${user.id}`);
        setRequests(res.data);
      } catch (err) {
        console.error("Error fetching requests", err);
      }
    };
    if (user) fetchMyRequests();
  }, [user.id]);

  return (
    <div className="client-dashboard-container">
      <h2>My Property Inquiries</h2>
      
      {requests.length === 0 ? (
        <p>No active requests. Browse properties to get started!</p>
      ) : (
        requests.map((req) => {
          const currentIdx = STAGES.indexOf(req.status);

          return (
            <div key={req.id} className="request-card-full">
              {/* Property Mini Header */}
              <div className="req-card-header">
                <img src={`http://localhost:5000/images/${req.image}`} alt={req.title} />
                <div className="req-details">
                  <h3>{req.title}</h3>
                  <p>📍 {req.location} | ₹ {req.price}</p>
                  <p className="visit-date">📅 Scheduled: {new Date(req.visit_date).toLocaleDateString()}</p>
                </div>
              </div>

              {/* 8-Stage Progress Bar */}
              <div className="progress-track-wrapper">
                <div className="progress-line-background"></div>
                <div 
                  className="progress-line-active" 
                  style={{ width: `${(currentIdx / (STAGES.length - 1)) * 100}%` }}
                ></div>
                
                <div className="steps-container">
                  {STAGES.map((stage, i) => (
                    <div key={i} className={`step-node ${i <= currentIdx ? "active" : ""}`}>
                      <div className="circle">{i + 1}</div>
                      <span className="label">{stage.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}