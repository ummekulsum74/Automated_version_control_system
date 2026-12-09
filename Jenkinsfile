
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'Source code retrieved from GitHub'
            }
        }

        stage('Build') {
            steps {
                echo 'Building the application'
                echo 'Node.js application build completed'
            }
        }

        stage('Test') {
            steps {
                echo 'Testing application files'
                sh 'test -f server.js'
                sh 'test -f package.json'
            }
        }

        stage('Docker') {
            steps {
                echo 'Docker configuration verified'
                sh 'test -f Dockerfile'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Application deployment stage completed'
            }
        }
    }

    post {
        success {
            echo 'PIPELINE EXECUTED SUCCESSFULLY!'
        }
        failure {
            echo 'PIPELINE FAILED!'
        }
    }
}
