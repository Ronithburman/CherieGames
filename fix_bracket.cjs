const fs = require('fs');
const file = 'src/components/RoomLobby.jsx';
let c = fs.readFileSync(file, 'utf8');
c = c.replace('    {\n    {\n      id: \'chess\',', '    {\n      id: \'chess\',');
c = c.replace('    {\r\n    {\r\n      id: \'chess\',', '    {\r\n      id: \'chess\',');
fs.writeFileSync(file, c);
