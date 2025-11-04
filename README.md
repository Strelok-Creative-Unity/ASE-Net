# AsyncSocketEngine - Net 

[ASE-Net](https://github.com/Strelok-Creative-Unity/ASE-Net) - Это движок для работы [AsyncSocket](https://github.com/strelok-js/AsyncSocket/tree/main) на Net.

## Примеры использования

### Серверная часть

```javascript
    const NetServer = AsyncSocketNetServer({}, { port: 52000 });
```

### Клиентская часть

```javascript
    const socket = net.createConnection(52000, '127.0.0.1');
    NetClient = await AsyncSocketNetClient(socket);
```

### Работа с событиями

```javascript
// Сервер отправляет события
    NetServerClient.sendEmit('sc', { test: true });
```

```javascript
// Клиент слушает события
    NetClient.on('cs', (message) => {
        console.log(message.data)
    });
```
