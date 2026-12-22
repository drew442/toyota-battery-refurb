"""A generated QR stream for the fictional serial 000TEST-QR-08."""


def simulated_camera(page):
    return page.evaluate("""bits => {
          const c = document.createElement('canvas')
          c.width = c.height = 290
          const ctx = c.getContext('2d')
          ctx.fillStyle = 'white'
          ctx.fillRect(0,0,290,290)
          ctx.fillStyle = 'black'
          for (let i=0;i<bits.length;i++) if(bits[i]==='1') ctx.fillRect((4+i%21)*10,(4+Math.floor(i/21))*10,10,10)
          window.fakeQR = c
          window.mockStream = () => {
            const stream = c.captureStream(5)
            ctx.fillRect(0,0,1,1)
            const track = window.mockTrack = stream.getVideoTracks()[0]
            // Keep frames arriving after the browser attaches the video element.
            const timer = setInterval(() => {
              if (track.readyState === 'ended') return clearInterval(timer)
              ctx.fillRect(0,0,1,1)
            }, 100)
            return stream
          }
          navigator.mediaDevices.getUserMedia = async () => { throw new Error('Access denied') }
          return c.toDataURL()
        }""", "111111101000101111111100000101101001000001101110101111101011101101110101010101011101101110100111101011101100000101010101000001111111101010101111111000000000000000000000110011100000100101111000001011000101010111011100110010101001000010011010011101011000001011100001010111011000000001011101010011111111100001000101101100000101100000111101101110101110111100001101110100010111101111101110100100100111000100000101111100101101111111101111011010011")
