import puppeteer from 'puppeteer-core'
import path from 'path'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const ARTIFACT_DIR = 'C:\\Users\\adity\\.gemini\\antigravity\\brain\\6f0409dd-a394-43ce-818d-a620be174613'

async function run() {
  console.log('Launching browser...')
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    defaultViewport: { width: 1280, height: 800 },
  })

  try {
    const page = await browser.newPage()
    console.log('Navigating to http://localhost:5173...')
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2', timeout: 30000 })
    await new Promise((r) => setTimeout(r, 2000))

    // 1. Welcome Screen Screenshot
    const welcomeShot = path.join(ARTIFACT_DIR, 'scholar_ai_welcome.png')
    await page.screenshot({ path: welcomeShot, fullPage: false })
    console.log('Captured welcome screen:', welcomeShot)

    // 2. Click first suggested question
    console.log('Clicking suggested question...')
    const buttons = await page.$$('button')
    let found = false
    for (const btn of buttons) {
      const text = await page.evaluate((el) => el.innerText, btn)
      if (text.includes('aggregation and composition')) {
        await btn.click()
        found = true
        break
      }
    }
    if (!found) {
      console.log('Could not find specific suggested question button, clicking first suggested card')
      const firstCard = await page.$('button[class*="text-left"]')
      if (firstCard) await firstCard.click()
    }

    console.log('Waiting for response from Ollama/n8n...')
    // Wait for response: wait until an assistant message or error appears and thinking indicator disappears
    await page.waitForFunction(
      () => {
        const bodyText = document.body.innerText
        return (
          (bodyText.includes('Aggregation') || bodyText.includes('association') || bodyText.includes('source') || bodyText.includes('Error')) &&
          !bodyText.includes('Thinking…')
        )
      },
      { timeout: 60000 }
    )
    await new Promise((r) => setTimeout(r, 1500))

    // 3. Response Screenshot
    const responseShot = path.join(ARTIFACT_DIR, 'scholar_ai_chat_response.png')
    await page.screenshot({ path: responseShot, fullPage: false })
    console.log('Captured chat response:', responseShot)

    // 4. Click sources button to expand sources
    console.log('Looking for sources button...')
    const allBtns = await page.$$('button')
    for (const btn of allBtns) {
      const text = await page.evaluate((el) => el.innerText, btn)
      if (text.toLowerCase().includes('source')) {
        await btn.click()
        console.log('Clicked sources button')
        break
      }
    }
    await new Promise((r) => setTimeout(r, 1000))

    // 5. Expand first source excerpt
    const sourceCardBtns = await page.$$('div[class*="border"] button')
    if (sourceCardBtns.length > 0) {
      await sourceCardBtns[0].click()
      console.log('Expanded first source excerpt')
    }
    await new Promise((r) => setTimeout(r, 1000))

    const sourcesShot = path.join(ARTIFACT_DIR, 'scholar_ai_sources_expanded.png')
    await page.screenshot({ path: sourcesShot, fullPage: false })
    console.log('Captured expanded sources:', sourcesShot)

    // 6. Enter a second question in input
    console.log('Entering follow-up question...')
    const textarea = await page.$('textarea')
    if (textarea) {
      await textarea.type('What are the five phases of object-oriented development?')
      await page.keyboard.press('Enter')
      console.log('Sent second question, waiting for response...')
      await page.waitForFunction(
        () => {
          const bodyText = document.body.innerText
          return (
            (bodyText.includes('analysis') || bodyText.includes('design') || bodyText.includes('phases') || bodyText.includes('system')) &&
            !bodyText.includes('Thinking…')
          )
        },
        { timeout: 60000 }
      )
      await new Promise((r) => setTimeout(r, 1500))

      const multiTurnShot = path.join(ARTIFACT_DIR, 'scholar_ai_multiturn_chat.png')
      await page.screenshot({ path: multiTurnShot, fullPage: false })
      console.log('Captured multi-turn chat:', multiTurnShot)
    }

    console.log('ALL SCREENSHOTS AND INTERACTIONS COMPLETED SUCCESSFULLY!')
  } catch (err) {
    console.error('Error during browser testing:', err)
  } finally {
    await browser.close()
  }
}

run()
