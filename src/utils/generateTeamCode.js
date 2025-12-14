import { Team } from '../models/team.model.js';

const generateTeamCode = async () => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code;
    let isUnique = false;

    while (!isUnique) {
        code = '';
        for (let i = 0; i < 8; i++) {
            code += characters.charAt(Math.floor(Math.random() * characters.length));
        }

        // Check if code already exists
        const existingTeam = await Team.findOne({ code });
        if (!existingTeam) {
            isUnique = true;
        }
    }

    return code;
};

export { generateTeamCode };
