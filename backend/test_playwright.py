import os
import sys
import asyncio
from playwright.async_api import async_playwright

# Artifact directory path
ARTIFACT_DIR = r"C:\Users\pbkan\.gemini\antigravity\brain\f54000d2-cebf-4270-8bf5-be49b00b65de"

async def run_test():
    print("Launching Playwright...")
    async with async_playwright() as p:
        # Launch headless browser
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 960})
        
        # Listen for console errors
        console_errors = []
        page = await context.new_page()
        page.on("console", lambda msg: console_errors.append(f"[{msg.type}] {msg.text}") if msg.type in ["error", "warning"] else None)
        
        print("Navigating to http://localhost:5173/ ...")
        try:
            await page.goto("http://localhost:5173/", wait_until="networkidle", timeout=15000)
        except Exception as e:
            print(f"Failed to navigate to Vite page: {e}")
            await browser.close()
            return False
            
        print("Taking Step 1 (Initial Page) screenshot...")
        step1_path = os.path.join(ARTIFACT_DIR, "step1_initial.png")
        await page.screenshot(path=step1_path)
        print(f"Saved initial screenshot to {step1_path}")
        
        # Fill out Prediction Form
        print("Filling out prediction form parameters (Weather=Foggy, Road=Highway)...")
        # Select Weather select (1st select)
        await page.locator("select").nth(0).select_option("Foggy")
        # Select Road Type select (2nd select)
        await page.locator("select").nth(1).select_option("Highway")
        
        # Set slider values via JS evaluation
        print("Setting slider variables (Hour=23, Visibility=1.5km, Temp=-2°C)...")
        await page.evaluate("""
            const sliders = document.querySelectorAll('input[type=range]');
            // Hour
            sliders[0].value = 23;
            sliders[0].dispatchEvent(new Event('input', { bubbles: true }));
            sliders[0].dispatchEvent(new Event('change', { bubbles: true }));
            
            // Visibility
            sliders[1].value = 1.5;
            sliders[1].dispatchEvent(new Event('input', { bubbles: true }));
            sliders[1].dispatchEvent(new Event('change', { bubbles: true }));
            
            // Temperature
            sliders[2].value = -2;
            sliders[2].dispatchEvent(new Event('input', { bubbles: true }));
            sliders[2].dispatchEvent(new Event('change', { bubbles: true }));
        """)
        
        # Wait a moment for UI to reflect changes
        await page.wait_for_timeout(1000)
        
        print("Submitting the prediction form...")
        await page.click("button[type=submit]")
        
        print("Waiting for severity card to load...")
        try:
            await page.wait_for_selector("text=Predicted Severity", timeout=5000)
            print("Severity badge rendered successfully!")
        except Exception as e:
            print(f"Severity badge did not render in time: {e}")
            
        print("Taking Step 2 (Prediction Result) screenshot...")
        step2_path = os.path.join(ARTIFACT_DIR, "step2_prediction.png")
        await page.screenshot(path=step2_path)
        print(f"Saved prediction screenshot to {step2_path}")
        
        # Open and interact with First Aid panel
        print("Selecting 'shock' in first aid dropdown...")
        # 3rd select is in the First Aid panel
        await page.locator("select").nth(2).select_option("shock")
        
        # Wait a moment for dynamic steps load
        await page.wait_for_timeout(1000)
        
        # Click the first first-aid checklist step just to show interaction
        try:
            await page.locator("li").first.click()
            print("Checked off the first first-aid instruction step successfully")
        except Exception as e:
            print(f"Could not interact with checklist step: {e}")
            
        print("Verifying if the Critical Warning Banner is present...")
        banner_present = await page.is_visible("text=Critical Medical Warning")
        print(f"Medical disclaimer warning banner visible: {banner_present}")
        
        print("Taking Step 3 (First Aid Panel Interaction) screenshot...")
        step3_path = os.path.join(ARTIFACT_DIR, "step3_firstaid.png")
        await page.screenshot(path=step3_path)
        print(f"Saved first-aid screenshot to {step3_path}")
        
        # Print console errors
        print("\n--- Browser Console Log Audit ---")
        if len(console_errors) == 0:
            print("No console warnings or errors found.")
        else:
            for log in console_errors:
                print(log)
        print("---------------------------------\n")
        
        await browser.close()
        return True

if __name__ == "__main__":
    asyncio.run(run_test())
