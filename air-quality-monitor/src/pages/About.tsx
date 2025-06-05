import { useEffect, useState } from "react";
import { fetchTeamInfo } from "../api/aboutApi";

const About = () => {
    const [team, setTeam] = useState<any[]>([]);

    useEffect(() => {
        fetchTeamInfo().then(setTeam).catch(console.error);
    }, []);

    return (
        <div>
            <h1 className="text-4xl font-bold text-green-800 mb-4">O nas</h1>
            {team.length ? (
                <ul>
                    {team.map((member, index) => (
                        <li key={index}>{member.name} — {member.role}</li>
                    ))}
                </ul>
            ) : (
                <p>Завантаження...</p>
            )}
        </div>
    );
};

export default About;
