
pipeline {
    agent any

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo 'Code retrieved from GitHub'
            }
        }

        stage('Build') {
            steps {
                echo 'Building application'
                sh 'test -f server.js'
                sh 'test -f package.json'
            }
        }

        stage('Test') {
            steps {
                echo 'Testing application files'
                sh 'test -f server.js'
                sh 'test -f package.json'
            }
        }

        stage('Docker Build') {
            steps {
                echo 'Building Docker image'
                sh 'docker build -t automated-version-control .'
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying application'

                sh 'docker rm -f devops-app || true'

                sh 'docker run -d --name devops-app -p 3001:3000 automated-version-control'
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
