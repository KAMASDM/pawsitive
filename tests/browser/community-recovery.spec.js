const { test, expect } = require('@playwright/test');
const pet = { name: 'Olive', type: 'Cat', slug: 'olive', privacy: { isPrivate: false }, image: '/src/assets/landing/pawppy-companions-720.webp' };
const post = { caption: 'A shared afternoon', mediaUrl: '/src/assets/landing/pawppy-companions-720.webp', mediaType: 'image', timestamp: Date.now(), likes: [], comments: {} };
const callable = (route, result) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ result }) });
const failure = route => route.fulfill({ status: 500, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: { status: 'INTERNAL', message: 'Provider unavailable' } }) });
const directory = { pets: { neighbour: { olive: pet } }, nextCursor: null };
test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });
test.beforeEach(async ({ page, context, request }) => {
  await context.route('**/*', route => ['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await page.route('**/listPublicPets', route => callable(route,directory));
  await page.route('**/getPublicPetProfile', route => callable(route,{ pet, owner: { displayName: 'Local parent' }, posts: { story: post } }));
  const email = `community-recovery-${Date.now()}-${Math.random()}@example.test`, password = 'local-test-password';
  const account = await (await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { data: { email,password,returnSecureToken:true } })).json();
  await request.post('http://127.0.0.1:9098/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key',{ headers:{Authorization:'Bearer owner'},data:{localId:account.localId,emailVerified:true} });
  await request.put(`http://127.0.0.1:9015/users/${account.localId}.json?ns=demo-pawppy-default-rtdb&access_token=owner`,{data:{displayName:'Local reviewer',email,productMeasurementEnabled:false}});
  await page.goto('/login'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0); await page.getByLabel('Email Address').fill(email); await page.getByLabel('Password',{exact:true}).fill(password); await page.getByRole('button',{name:'Sign In',exact:true}).click();
  await expect(page).toHaveURL(/today/); await expect(page.getByRole('link',{name:/Olive/})).toBeVisible();
});

test('a failed directory request can retry without leaving a permanent spinner',async({page})=>{
  let calls=0;
  await page.route('**/listPublicPets',route=>++calls===1?failure(route):callable(route,directory));
  await page.goto('/community'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('Shared stories couldn’t load');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(page.getByText('A shared afternoon',{exact:false})).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('partial failures keep successful stories and retry only failed profiles',async({page})=>{
  let failedCalls=0;
  await page.route('**/listPublicPets',route=>callable(route,{pets:{neighbour:{olive:pet,second:{...pet,name:'Luna'}}},nextCursor:null}));
  await page.route('**/getPublicPetProfile',route=>{
    const id=route.request().postDataJSON().data.petId;
    if(id==='second'&&++failedCalls===1)return failure(route);
    return callable(route,{pet:{...pet,name:id==='second'?'Luna':'Olive'},posts:{story:{...post,caption:id==='second'?'A recovered story':'A shared afternoon'}}});
  });
  await page.goto('/community'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByText('A shared afternoon',{exact:false})).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Some stories couldn’t load');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(page.getByText('A recovered story',{exact:false})).toBeVisible();
  await expect(page.getByText('A shared afternoon',{exact:false})).toHaveCount(1);
});

test('empty directory pages continue and malformed legacy posts do not crash the feed or lose comment focus',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  let pages=0;
  await page.route('**/listPublicPets',route=>callable(route,++pages===1?{pets:{},nextCursor:'neighbour:first'}:directory));
  await page.route('**/getPublicPetProfile',route=>callable(route,{pet,posts:{removed:null,bad:false,story:{...post,likes:{friend:true},comments:{removed:null,bad:false,one:{text:'Hello',userName:'Friend'}}},invalid:{caption:{bad:true}}}}));
  await page.goto('/community'); await expect(page.locator('.app-frame')).toBeAttached(); await expect(page.locator('[data-launch-splash]')).toHaveCount(0);
  await expect(page.getByText('A shared afternoon',{exact:false})).toBeVisible();
  await expect(page.getByText('1 like',{exact:true})).toBeVisible();
  const comment=page.getByLabel('Add a comment',{exact:true});
  await comment.click();await comment.pressSequentially('A happy afternoon');
  await expect(comment).toHaveValue('A happy afternoon');await expect(comment).toBeFocused();
  expect(pages).toBe(2);expect(errors).toEqual([]);
});
