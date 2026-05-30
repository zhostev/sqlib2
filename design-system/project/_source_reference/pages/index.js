import Link from 'next/link';
import Head from 'next/head';
import { Button, Container, Box, Typography, Grid } from '@mui/material';

export default function Home() {
  return (
    <Box display="flex" flexDirection="column" minHeight="100vh">
      <Head>
        <title>SQLib Platform</title>
        <meta name="description" content="A Leading Solution in Quantitative Trading" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <Container component="main" maxWidth="md" sx={{ flex: 1, py: 8 }}>
        <Box textAlign="center">
          <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold' }}>
            SQLib Platform
          </Typography>
          <Typography variant="subtitle1" component="p" gutterBottom>
            A Leading Solution in Quantitative Trading.
          </Typography>

          <Box mt={4}>
            <Grid container spacing={2} justifyContent="center">
              <Grid item>
                <Link href="/config" passHref>
                  <Button variant="contained" color="primary">
                    Configuration Management
                  </Button>
                </Link>
              </Grid>
              <Grid item>
                <Link href="/data" passHref>
                  <Button variant="contained" color="secondary">
                    Data Management
                  </Button>
                </Link>
              </Grid>
              <Grid item>
                <Link href="/model" passHref>
                  <Button variant="contained" color="success">
                    Model Management
                  </Button>
                </Link>
              </Grid>
              <Grid item>
                <Link href="/evaluation" passHref>
                  <Button variant="contained" color="warning">
                    Evaluation
                  </Button>
                </Link>
              </Grid>
            </Grid>
          </Box>
        </Box>
      </Container>

      <Box
        component="footer"
        bgcolor="text.secondary"
        color="white"
        py={3}
        mt="auto"
        textAlign="center"
      >
        <Container maxWidth="md">
          <Typography variant="body1">
            © 2023 SQLib Platform. All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
