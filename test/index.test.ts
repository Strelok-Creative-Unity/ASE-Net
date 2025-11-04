import { AsyncSocket, AsyncSocketServer } from 'asyncsocket';
import { AsyncSocketNetClient, AsyncSocketNetServer, NetEngine, NetServerEngine } from '../src/index';
import * as net from 'net';

describe('Net Server + Client', () => {
    let NetClient: AsyncSocket<NetEngine>;
    let NetServer: AsyncSocketServer<NetServerEngine, AsyncSocket<NetEngine>>;
    let NetServerClient: AsyncSocket<NetEngine>;
    beforeAll(() => {
        NetServer = AsyncSocketNetServer({}, { port: 52000 });
    });

    afterAll(() => {
        if (NetClient) {
            NetClient.engine.socket.end();
        }

        if (NetServer) {
            NetServer.engine.server.close();
        }
    });

    it('should establish a connection', async () => {
        const connectionPromise = new Promise<void>((resolve) => {
            NetServer.on('connection', (socket) => {
                console.log('connection');
                NetServerClient = socket;
                socket.on('message', (message) => {
                    message.sendNoReply({ isEvent: false, data: message.data });
                });
                expect(socket).toBeDefined();
                resolve();
            });
        });
        const socket = net.createConnection(52000, '127.0.0.1');
        NetClient = await AsyncSocketNetClient(socket);
        const response = await NetClient.send<{ test: boolean }>({ test: true });
        NetClient.sendNoReply({ test: true });
        await connectionPromise;
    });

    it('should send and receive a message', async () => {
        const response = await NetClient.send<{ test: boolean }>({ test: true });
        expect(response.data.test).toBe(true);

        const response2 = await NetClient.send<{ test: string }>({ test: 'text' });
        expect(response2.data.test).toBe('text');
    });

    it('should send and receive a emit s => c', async () => {
        NetClient.on('sc', (message) => {
            expect((message.data as { test: boolean }).test).toBe(true);
        });
        NetServerClient.sendEmit('sc', { test: true });
    });

    it('should send and receive a emit c => s', async () => {
        NetServerClient.on('cs', (message) => {
            expect((message.data as { test: boolean }).test).toBe(true);
        });
        NetClient.sendEmit('cs', { test: true });

        NetClient.on('anyMessage', (message) => {
            expect(message.data.test).toBe(true);
        });
    });
});
