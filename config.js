// Built-in Cesium ion token, so visitors see the photoreal 3D map without pasting one.
// Use a token restricted to https://harry-nichols.github.io under "Allowed URLs" on ion.cesium.com,
// because anyone can read this file. Leave it as '' to make visitors paste their own.
window.KIVA_ION_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6IjRxaFJYX1hGb1Z6U2ZYY1QiLCJqdGkiOiJiMGI3NmE3Ni0yNzBjLTQwZTYtYmEyYS1hZjE5ZmY2MWFmMDgiLCJpZCI6NTcxOTQwLCJzdWIiOiJoYXJyeWFsZXhhbmRlcm5pY2hvbHMiLCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoiS2l2YSIsImlhdCI6MTc5Nzg3OTA0NH0.Wz7yVYvlc4pIDuusSn8_RgSMMBdLFROalhNPqPpLWgo';

// Where Harry's saved version of the site, and people's logins, are kept: a free Firebase project. Both values are meant to be public:
// who may read or change what is decided by the rules in tools/cloud/firestore.rules, not by these.
// Leave apiKey as '' to switch signing in and saving off. Set-up steps: tools/cloud/README.md.
window.KIVA_CLOUD = {projectId: 'kiva-sauna', apiKey: 'AIzaSyDTQkp78Mv9OcVYDsxt3UAHxpRgz8at6QM'};
