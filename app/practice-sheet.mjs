// Fixed serials for Trial A in physical slot order. Each hexadecimal word is one
// 21-bit row of a version 1 QR matrix (level M, alphanumeric, Python qrcode).
const labels = [
  ['000SIM-01', '1fcd7f 104341 17545d 17515d 17515d 105a41 1fd57f 001800 17c67c 1117e4 175564 0aa3e4 0cdd28 001d30 1fcaa5 105828 1752be 1753f4 175d74 104fc5 1fd938'],
  ['000SIM-02', '1fc27f 105f41 174d5d 17465d 17595d 104941 1fd57f 000b00 154e12 0c1c6a 0f7515 01a06a 016159 0016ae 1fcef4 1047a6 175acf 17447a 175505 10444b 1fd949'],
  ['000SIM-18', '1fda7f 105141 175b5d 17425d 175b5d 104c41 1fd57f 000c00 13fa97 1aa395 13d32d 0529dc 027ff3 0015c3 1fd637 105c79 175ce7 1755ec 174baf 104726 1fd1aa'],
  ['000SIM-04', '1fcb7f 105041 17475d 17445d 17595d 104141 1fd57f 000f00 154612 1a806a 03e115 19906a 047159 0012ae 1fc2c4 104ba6 175acf 174c7a 175d05 10444b 1fd549'],
  ['000SIM-05', '1fca7f 105b41 174e5d 17435d 17515d 104d41 1fd57f 000300 154212 1b8c6a 13e915 1d146a 0ecd59 001ebe 1fc2c4 104ba6 1752cf 17487a 175505 104c4b 1fd149'],
  ['000SIM-06', '1fc97f 105441 174b5d 17475d 17555d 104d41 1fd57f 000300 154612 1e246a 0cd515 0eb46a 046d59 0016ae 1fcae4 1047a6 1756cf 174c7a 175105 10444b 1fdd49'],
  ['000SIM-07', '1fd27f 105441 175a5d 174f5d 17535d 104c41 1fd57f 000400 13fa97 009795 1f532d 111ddc 047bf3 0011d3 1fd207 105859 1750f7 1755cc 1743af 104726 1fd1aa'],
  ['000SIM-08', '1fd37f 104c41 174b5d 17515d 175d5d 105641 1fd57f 001b00 1176f9 173707 026278 1928f8 0efdcb 0011c3 1fddb9 104714 17565d 174317 174268 1048d9 1fd5db'],
  ['000SIM-09', '1fca7f 104f41 17555d 17515d 175d5d 105241 1fd57f 001000 17ca7c 1803e4 03ed64 0c2be4 0a7928 001530 1fcaa5 105008 1756be 175ff4 175d74 1047c5 1fd938'],
  ['000SIM-10', '1fd37f 104d41 17495d 17595d 175d5d 105241 1fd57f 001b00 117af9 1a9307 127e78 11a8f8 0755cb 001dc3 1fd5b9 104f34 17524d 174f37 174a68 1040d9 1fdddb'],
  ['000SIM-11', '1fda7f 105541 174a5d 17595d 17465d 104b41 1fd57f 001b00 16eb4b 15a7e4 056a09 1f8652 03d128 00125d 1fdf13 105828 1749c3 175e62 175574 1044a8 1fdc8e'],
  ['000SIM-12', '1fd17f 104941 17455d 175a5d 17515d 105e41 1fd57f 001700 117af9 1e3707 1d4a78 068cf8 0749cb 0019c3 1fdd99 104334 175e4d 174f37 174668 1040d9 1fd5db'],
  ['000SIM-13', '1fd07f 104241 174c5d 175d5d 17595d 105241 1fd57f 001b00 117ef9 1f3b07 0d4278 0208f8 0df5cb 0015d3 1fdd99 104334 17564d 174b37 174e68 1048d9 1fd1db'],
  ['000SIM-14', '1fcc7f 105d41 17445d 174c5d 17555d 104d41 1fd57f 000700 154612 1e306a 074515 17986a 0b7d59 0016ae 1fcac4 104ba6 175adf 174c5a 175505 10444b 1fdd49'],
  ['000SIM-15', '1fcd7f 105641 174d5d 174b5d 175d5d 104141 1fd57f 000b00 154212 1f3c6a 174d15 131c6a 01c159 001abe 1fcac4 104ba6 1752df 17485a 175d05 104c4b 1fd949'],
  ['000SIM-16', '1fc27f 104a41 17545d 175c5d 17555d 105241 1fd57f 001800 17ca7c 0237e4 0f6d64 181fe4 0c7d28 001120 1fce95 105428 175aae 175fd4 175574 1047c5 1fd938'],
  ['000SIM-17', '1fc37f 104141 175d5d 175b5d 175d5d 105e41 1fd57f 001400 17ce7c 033be4 1f6564 1c9be4 06c128 001d30 1fce95 105428 1752ae 175bd4 175d74 104fc5 1fdd38'],
  ['000SIM-03', '1fdf7f 105c41 17455d 17525d 17465d 104b41 1fd57f 001f00 16eb4b 15b3e4 0efa09 06aa52 0cc128 00125d 1fdf33 105428 1745d3 175e42 175174 1044a8 1fdc8e'],
  ['000SIM-19', '1fcd7f 104241 17565d 17595d 17515d 105e41 1fd57f 001800 17ca7c 1cb3e4 074964 0223e4 057528 001130 1fc2a5 105008 1756ae 175fd4 175574 1047c5 1fd138'],
  ['000SIM-20', '1fc97f 105041 17465d 17455d 17555d 104541 1fd57f 000700 154a12 13146a 1d7515 0f846a 09d159 0016ae 1fced4 104fa6 1752cf 174c5a 175505 10484b 1fdd49'],
]

const grid = document.querySelector('main')
for (const [index, [serial, rows]] of labels.entries()) {
  const tile = document.createElement('figure')
  tile.dataset.slot = index + 1
  tile.textContent = 'Slot ' + (index + 1)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 290
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 290, 290)
  ctx.fillStyle = 'black'
  // Keep a four-module white margin around every code.
  rows.split(' ').forEach((word, y) => {
    const bits = parseInt(word, 16)
    for (let x = 0; x < 21; x++) {
      if (bits & (1 << (20 - x))) ctx.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10)
    }
  })
  const caption = document.createElement('figcaption')
  caption.textContent = serial
  tile.append(canvas, caption)
  grid.append(tile)
}

document.querySelector('button').addEventListener('click', () => window.print())
