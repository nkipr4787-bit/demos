"""Check the static page and both copies of the builder in Chromium."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    # Mirror a static host that supports seeking in the MP4.
    def do_GET(self):
        if self.path != '/coles.mp4' or 'Range' not in self.headers:
            return super().do_GET()
        media = Path(self.directory, 'coles.mp4').read_bytes()
        start, end = self.headers['Range'].removeprefix('bytes=').split('-')
        first, last = int(start), min(int(end or len(media) - 1), len(media) - 1)
        self.send_response(206)
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {first}-{last}/{len(media)}')
        self.send_header('Content-Length', str(last - first + 1))
        self.send_header('Content-Type', 'video/mp4')
        self.end_headers()
        self.wfile.write(media[first:last + 1])

    def log_message(self, *args):
        pass


def fits(frame):
    assert frame.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if frame.parent_frame:
        frame.wait_for_function('document.body.getBoundingClientRect().height <= innerHeight')


def exercise(frame, page):
    frame.locator('#metrics').wait_for()
    metrics = frame.locator('#metrics strong')
    run = frame.get_by_role('button', name='Run checks')
    publish = frame.get_by_role('button', name='Publish segment')
    name = frame.get_by_label('Segment name')
    assert metrics.all_text_contents() == ['113', '13', '82.5%', '$33.83']
    assert publish.is_disabled()
    fits(frame)

    frame.get_by_text('Try zero matches').click()
    assert metrics.all_text_contents() == ['0', '0', '–', '–']
    assert 'Nobody bought that often' in frame.locator('#review').inner_text()
    run.click()
    assert publish.is_disabled()
    assert frame.locator('li .issue').count() == 2

    frame.get_by_role('button', name='Reset rules').click()
    run.click()
    assert publish.is_enabled()
    frame.get_by_label('State or territory').select_option('VIC')
    assert publish.is_disabled()
    run.click()
    assert frame.locator('li .issue').count() == 1
    assert metrics.all_text_contents()[:2] == ['36', '4']
    frame.locator('select').last.select_option('15')
    assert metrics.all_text_contents()[:2] == ['34', '6']
    name.fill('  ')
    run.click()
    assert publish.is_disabled()
    name.fill('Victoria coffee')
    run.click()
    assert publish.is_enabled()
    publish.click()
    assert publish.is_disabled()
    assert 'Victoria coffee' in frame.locator('#published').inner_text()
    fits(frame)

    with page.expect_download() as download:
        frame.get_by_role('link', name='Download SEG-001').click()
    saved = json.loads(download.value.path().read_text())
    assert set(saved) == {'id', 'rules', 'totals'}
    assert saved['rules']['name'] == 'Victoria coffee'
    assert saved['totals']['reach'] == 34

    name.fill('VICTORIA COFFEE')
    run.click()
    assert publish.is_disabled()
    frame.get_by_label('Category').select_option('Cereal')
    assert name.input_value() == 'VICTORIA COFFEE'
    frame.get_by_role('button', name='Reset rules').click()
    frame.get_by_label('Category').select_option('Pasta')
    assert name.input_value() == 'Pasta buyers'
    frame.get_by_label('Purchase period').select_option('60')
    frame.get_by_label('Minimum purchases').select_option('1')
    run.click()
    publish.click()
    assert frame.locator('.record').count() == 2
    assert frame.locator('.record').last.inner_text().find('Victoria coffee') >= 0
    frame.locator('summary').click()
    fits(frame)


def check(browser, url, width):
    context = browser.new_context(viewport={'width': width, 'height': 844}, reduced_motion='reduce')
    context.set_default_timeout(6000)
    errors = []
    context.on('weberror', lambda event: errors.append(str(event.error)))
    page = context.new_page()
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    fits(page.main_frame)
    assert page.evaluate('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)')
    assert page.locator('.days li').count() == 9
    assert all(len(li.split()) <= 14 for li in page.locator('.days li').all_text_contents())
    assert len(page.locator('h1').inner_text().split()) <= 8
    for a in page.locator('.book').all():
        assert unquote(a.get_attribute('href')) == 'mailto:n.kipr4789@outlook.com?subject=15-minute call – Software Engineer - Hawthorn East'
    assert page.locator('a[href="tel:0406572461"]').count() == 3
    assert page.locator('footer a').first.get_attribute('href') == 'https://github.com/nkipr4787-bit'
    page.wait_for_function('document.querySelector("video").readyState >= 1')
    assert page.locator('video').evaluate('(v)=>v.duration===22 && v.paused && v.controls && v.muted && v.playsInline && v.videoWidth===1920 && v.videoHeight===1080')
    page.locator('video').evaluate('v=>v.play()')
    page.wait_for_function('document.querySelector("video").currentTime > 0.25')
    page.locator('video').evaluate('v=>{v.currentTime=21.6}')
    page.wait_for_function('document.querySelector("video").ended')
    exercise(page.frames[1], page)
    with page.expect_popup() as popup:
        page.get_by_text('Open full screen').click()
    full = popup.value
    full.wait_for_load_state()
    assert full.url == url + 'project/'
    exercise(full.main_frame, full)

    # Hold back the response to inspect the pending state, then fail and retry.
    full.route('**/shoppers.json', lambda r: r.fulfill(status=503), times=1)
    full.reload()
    full.get_by_role('alert').wait_for()
    assert not full.locator('#metrics').count()
    requests = []
    full.route('**/shoppers.json', lambda route: requests.append(route), times=1)
    full.get_by_text('Retry').click()
    full.get_by_text('Loading shopper records…').wait_for()
    assert not full.locator('#metrics').count()
    with full.expect_response('**/shoppers.json'):
        if not requests:
            full.wait_for_timeout(100)
        requests[0].continue_()
    full.locator('#metrics').wait_for()
    assert full.locator('#metrics strong').first.inner_text() == '113'
    assert not errors, errors
    context.close()
    print(f'{width}px passed. Film, contacts, inline and full page, export, loading, failure and retry.')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get('CHROME'))
            for width in (1440, 390):
                check(browser, f'http://127.0.0.1:{server.server_port}/', width)
            browser.close()
        server.shutdown()
