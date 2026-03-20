import { Link } from "react-router-dom";

export default function AgentSidebar(){

return(

<div className="sidebar">

<h2>Agent Panel</h2>

<Link to="/agent">Dashboard</Link>
<Link to="/agent/requests">Client Requests</Link>

</div>

);

}