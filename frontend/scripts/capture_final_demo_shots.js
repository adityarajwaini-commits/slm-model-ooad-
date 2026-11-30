import puppeteer from 'puppeteer-core'
import path from 'path'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const ARTIFACT_DIR = 'C:\\Users\\adity\\.gemini\\antigravity\\brain\\6f0409dd-a394-43ce-818d-a620be174613'
const DOCS_DIR = 'c:\\Users\\adity\\OneDrive\\Desktop\\slm project\\docs\\screenshots'

async function run() {
  console.log('Launching browser for final demonstration captures...')
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    defaultViewport: { width: 1440, height: 900 },
  })

  try {
    const page = await browser.newPage()
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2', timeout: 30000 })
    await new Promise((r) => setTimeout(r, 1500))

    // 1. Welcome Screen
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_welcome_hero.png') })
    await page.screenshot({ path: path.join(DOCS_DIR, '01_welcome_hero.png') })
    console.log('Saved 01_welcome_hero.png')

    // 2. Click "What is the difference between aggregation and composition in UML?"
    const buttons = await page.$$('button')
    for (const btn of buttons) {
      const text = await page.evaluate((el) => el.innerText, btn)
      if (text.includes('aggregation and composition')) {
        await btn.click()
        break
      }
    }

    console.log('Waiting for response...')
    await page.waitForFunction(
      () => {
        const body = document.body.innerText
        return (body.includes('Aggregation') || body.includes('association') || body.includes('composition')) && !body.includes('Thinking…')
      },
      { timeout: 60000 }
    )
    await new Promise((r) => setTimeout(r, 1500))

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_qa_response.png') })
    await page.screenshot({ path: path.join(DOCS_DIR, '02_grounded_answer.png') })
    console.log('Saved 02_grounded_answer.png')

    // 3. Expand sources
    const allBtns = await page.$$('button')
    for (const btn of allBtns) {
      const text = await page.evaluate((el) => el.innerText, btn)
      if (text.toLowerCase().includes('source')) {
        await btn.click()
        break
      }
    }
    await new Promise((r) => setTimeout(r, 800))

    const sourceCardBtns = await page.$$('div[class*="border"] button')
    if (sourceCardBtns.length > 0) {
      await sourceCardBtns[0].click()
    }
    await new Promise((r) => setTimeout(r, 800))

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_source_drawer.png') })
    await page.screenshot({ path: path.join(DOCS_DIR, '03_source_citations.png') })
    console.log('Saved 03_source_citations.png')

    // 4. Ask Out-of-Scope question
    const textarea = await page.$('textarea')
    if (textarea) {
      await textarea.type('What is quantum entanglement in physics?')
      await page.keyboard.press('Enter')
      await page.waitForFunction(
        () => {
          const body = document.body.innerText
          return (body.includes('could not find') || body.includes('general knowledge') || body.includes('not found') || body.includes('physics')) && !body.includes('Thinking…')
        },
        { timeout: 60000 }
      )
      await new Promise((r) => setTimeout(r, 1500))

      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_full_interface.png') })
      await page.screenshot({ path: path.join(DOCS_DIR, '04_multiturn_hallucination_guard.png') })
      console.log('Saved 04_multiturn_hallucination_guard.png')
    }

    console.log('All final screenshots saved to docs/screenshots and artifacts directory!')
  } catch (e) {
    console.error('Error taking screenshots:', e)
  } finally {
    await browser.close()
  }
}

run()
