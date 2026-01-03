const express = require('express')
const { open } = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const bcrypt = require('bcrypt')
const jwt  = require('jsonwebtoken')
const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'goodread.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`Server DB error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

// home route
app.get('/', (request, response) => {
  response.send('Server is working')
})
// middlewareFunction 
const authenticateToken = async (request, response, next) => {
  let jwtToken
  const authHeader = request.headers['authorization']

  if (authHeader !== undefined) {
    jwtToken = authHeader.split(' ')[1]
  } else {
    response.status(401).send('invalid access token')   
    return                                            
  }

  jwt.verify(jwtToken, 'MY_SECRET_TOKEN', async (error, user) => {
    if (error) {
      response.status(401).send('invalid access token') 
    } else {
      next()
    }
  })
}

// all the books
app.get("/books/", authenticateToken, async (request, response) => {
  const getBooksQuery = `
   SELECT
    *
   FROM
    book
   ORDER BY
    book_id;`;
  const booksArray = await db.all(getBooksQuery);
  response.send(booksArray);
});
// register the user
app.post('/users/', async (request, response) => {
  const {username, name, password, gender, location} = request.body
  const hashedPassword = await bcrypt.hash(password, 10)
  const selctedQuery = `
    SELECT * FROM user WHERE username='${username}';
  `
  const dbUser = await db.get(selctedQuery)
  if (dbUser === undefined) {
    const createUserQuery = `
    INSERT INTO
      user (username, name, password, gender, location)
    VALUES
      (
        '${username}',
        '${name}',
        '${hashedPassword}',
        '${gender}',
        '${location}'  
      );`
    await db.run(createUserQuery)
    response.send('user register successfully')
  } else {
    response.send('username is already exist ')
    response.status(400)
  }
})
// ADD book
app.post("/books/", async (request, response) => {
  const bookDetails = request.body;
  const {
    title,
    authorId,
    rating,
    ratingCount,
    reviewCount,
    description,
    pages,
    dateOfPublication,
    editionLanguage,
    price,
    onlineStores,
  } = bookDetails;
  const addBookQuery = `
    INSERT INTO
      book (title,author_id,rating,rating_count,review_count,description,pages,date_of_publication,edition_language,price,online_stores)
    VALUES
      (
        '${title}',
         ${authorId},
         ${rating},
         ${ratingCount},
         ${reviewCount},
        '${description}',
         ${pages},
        '${dateOfPublication}',
        '${editionLanguage}',
         ${price},
        '${onlineStores}'
      );`;

  const dbResponse = await db.run(addBookQuery);
  const bookId = dbResponse.lastID;
  response.send({ bookId: bookId });
});

//Update book 
app.put("/books/:bookId/", async (request, response) => {
  const { bookId } = request.params;
  const bookDetails = request.body;
  const {
    title,
    authorId,
    rating,
    ratingCount,
    reviewCount,
    description,
    pages,
    dateOfPublication,
    editionLanguage,
    price,
    onlineStores,
  } = bookDetails;
  const updateBookQuery = `
    UPDATE
      book
    SET
      title='${title}',
      author_id=${authorId},
      rating=${rating},
      rating_count=${ratingCount},
      review_count=${reviewCount},
      description='${description}',
      pages=${pages},
      date_of_publication='${dateOfPublication}',
      edition_language='${editionLanguage}',
      price=${price},
      online_stores='${onlineStores}'
    WHERE
      book_id = ${bookId};`;
  await db.run(updateBookQuery);
  response.send("Book Updated Successfully");
});


//Delete Book
app.delete("/books/:bookId/", async (request, response) => {
  const { bookId } = request.params;
  const deleteBookQuery = `
    DELETE FROM
      book
    WHERE
      book_id = ${bookId};`;
  await db.run(deleteBookQuery);
  response.send("Book Deleted Successfully");
});



// login page 
app.post('/login',async(request,response)=>{
  const {username,password} = request.body;
  const selctedQuery =`
      SELECT * FROM users WHERE username='${username}';
  `;
   const dbUser = await db.get(selctedQuery);
   if(dbUser !== undefined){
    const isPasswordMatch = await bcrypt.compare(password,dbUser.password);
    if(isPasswordMatch){
      const payload = {username:username}
      const jwtToken = jwt.sign(payload,'MY_SECRET_TOKEN')
      response.send(jwtToken);
    }
    else{
      response.send('user not successful');
      response.status(401)
    }
   }
   else{
     response.send('Invalid user');
     response.status(400);
   }
})