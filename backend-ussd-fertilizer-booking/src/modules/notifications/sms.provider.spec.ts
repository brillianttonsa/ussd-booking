import { AfricasTalkingSmsProvider } from './sms.provider';

describe('AfricasTalkingSmsProvider', () => {
  const provider = new AfricasTalkingSmsProvider({
    username: 'sandbox',
    apiKey: 'key',
    senderId: 'MBOLEA',
  });
  const answer = (body: object, status = 200) =>
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(body), { status }));

  afterEach(() => jest.restoreAllMocks());

  it('sends the message and returns the provider id', async () => {
    const fetchMock = answer({
      SMSMessageData: {
        Recipients: [{ statusCode: 101, status: 'Success', messageId: 'AT1' }],
      },
    });
    await expect(provider.send('+255754000111', 'Habari')).resolves.toEqual({
      real: true,
      providerId: 'AT1',
    });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://api.sandbox.africastalking.com/version1/messaging',
    );
    expect(Object.fromEntries(options!.body as URLSearchParams)).toEqual({
      username: 'sandbox',
      to: '+255754000111',
      message: 'Habari',
      from: 'MBOLEA',
    });
  });

  it('reports a refused message', async () => {
    answer({
      SMSMessageData: {
        Recipients: [
          { statusCode: 405, status: 'InsufficientBalance', messageId: 'None' },
        ],
      },
    });
    await expect(provider.send('+255754000111', 'x')).rejects.toThrow(
      'InsufficientBalance',
    );
  });

  it('reports a wrong API key', async () => {
    answer({}, 401);
    await expect(provider.send('+255754000111', 'x')).rejects.toThrow('401');
  });
});
