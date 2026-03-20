import { Link } from "react-router-dom";

export default function AdminSidebar(){

return(

<div className="sidebar">

<h2>Admin Panel</h2>

<Link to="/admin">Dashboard</Link>
<Link to="/admin/requests">Client Requests</Link>

</div>

);

}